import asyncio
from collections.abc import Iterable, Mapping
from itertools import count
from uuid import UUID

from app.projects.changes import PatternChange, apply_change
from app.projects.pattern import Pattern, TrackId
from app.rooms.schemas import (
    ByeMessage,
    ByeReason,
    ChangeMessage,
    PeopleMessage,
    Person,
    Place,
    PlaceMessage,
    RenamedMessage,
    SavedMessage,
    ServerMessage,
    SoundsMessage,
    WelcomeMessage,
)
from app.rooms.tickets import Seat
from app.sounds.schemas import SoundInfo

MAX_PEOPLE = 8
MAX_WAITING_MESSAGES = 256


def _first_free(numbers: Iterable[int], used: set[int]) -> int:
    return next(number for number in numbers if number not in used)


class Member:
    """Someone connected to a room. Their messages wait here until the connection sends them."""

    def __init__(self, client: UUID, person: Person) -> None:
        self.client = client
        self.person = person
        # Nothing, instead of a message, is the end.
        self.outbox: asyncio.Queue[str | None] = asyncio.Queue(MAX_WAITING_MESSAGES)
        self.is_too_slow = asyncio.Event()

    def send(self, message: ServerMessage) -> None:
        self.send_json(message.model_dump_json(by_alias=True))

    def send_json(self, message: str | None) -> None:
        try:
            self.outbox.put_nowait(message)
        except asyncio.QueueFull:
            self.is_too_slow.set()

    def dismiss(self, reason: ByeReason) -> None:
        self.send(ByeMessage(reason=reason))
        self.send_json(None)


class Room:
    """A beat in memory, with the people who are changing it.

    Nothing here waits for anything, so each change is applied and sent before the next one starts.
    That is what gives everyone the same order.
    """

    def __init__(
        self,
        project_id: UUID,
        name: str,
        pattern: Pattern,
        sounds: Mapping[TrackId, SoundInfo],
    ) -> None:
        self.project_id = project_id
        self.name = name
        self.pattern = pattern
        self.sounds = dict(sounds)
        self.members: list[Member] = []
        self.has_unsaved_changes = False
        self._ids = count(1)
        # The last change of each page, also of those that left, because they may come back.
        self.last_numbers: dict[UUID, int] = {}
        self._saved_numbers: dict[UUID, int] = {}

    def join(self, seat: Seat, client: UUID) -> Member | None:
        """Return nothing if the room is full."""
        # The same page, coming back before its previous connection was found to be lost.
        for previous in [member for member in self.members if member.client == client]:
            self.members.remove(previous)
            previous.send_json(None)
        if len(self.members) >= MAX_PEOPLE:
            return None

        people = [member.person for member in self.members]
        person = Person(
            id=next(self._ids),
            name=seat.username or self._get_guest_name({person.name for person in people}),
            mark=_first_free(range(MAX_PEOPLE), {person.mark for person in people}),
            is_owner=seat.is_owner,
            place=None,
        )
        member = Member(client, person)
        member.send(
            WelcomeMessage(
                you=person.id,
                name=self.name,
                pattern=self.pattern,
                sounds=self.sounds,
                people=[*people, person],
                last_number=self.last_numbers.get(client, 0),
            )
        )
        # It may have been saved while they were away.
        self._send_saved(member)
        self.members.append(member)
        self._send_people(but=member)
        return member

    def leave(self, member: Member) -> None:
        if member in self.members:
            self.members.remove(member)
            self._send_people()

    def change(self, member: Member, number: int, change: PatternChange) -> None:
        # A guest who was just removed may still have messages on their way.
        if member not in self.members:
            return
        # It arrived before the connection was lost, and the page could not know.
        if number <= self.last_numbers.get(member.client, 0):
            return
        self.pattern = apply_change(self.pattern, change)
        self.last_numbers[member.client] = number
        self.has_unsaved_changes = True
        self._send(ChangeMessage(by=member.person.id, number=number, change=change))

    def move(self, member: Member, place: Place) -> None:
        if member not in self.members:
            return
        member.person = member.person.model_copy(update={"place": place})
        self._send(PlaceMessage(by=member.person.id, place=place), but=member)

    def rename(self, name: str) -> None:
        self.name = name
        self._send(RenamedMessage(name=name))

    def change_sounds(self, sounds: Mapping[TrackId, SoundInfo]) -> None:
        self.sounds = dict(sounds)
        self._send(SoundsMessage(sounds=self.sounds))

    def remove_sound(self, sound_id: UUID) -> None:
        kept = {track: sound for track, sound in self.sounds.items() if sound.id != sound_id}
        if kept != self.sounds:
            self.change_sounds(kept)

    def confirm_saved(self, saved_numbers: dict[UUID, int]) -> None:
        self._saved_numbers = saved_numbers
        for member in self.members:
            self._send_saved(member)

    def dismiss_guests(self) -> None:
        for member in [member for member in self.members if not member.person.is_owner]:
            member.dismiss("removed")
            self.leave(member)

    def dismiss_everyone(self) -> None:
        for member in self.members:
            member.dismiss("deleted")
        self.members = []

    def _get_guest_name(self, used: set[str]) -> str:
        return next(name for number in count(1) if (name := f"Guest {number}") not in used)

    def _send_saved(self, member: Member) -> None:
        if number := self._saved_numbers.get(member.client):
            member.send(SavedMessage(number=number))

    def _send_people(self, but: Member | None = None) -> None:
        self._send(PeopleMessage(people=[member.person for member in self.members]), but)

    def _send(self, message: ServerMessage, but: Member | None = None) -> None:
        json = message.model_dump_json(by_alias=True)
        for member in self.members:
            if member is not but:
                member.send_json(json)
