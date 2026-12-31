import asyncio
import logging
from contextlib import suppress
from uuid import UUID

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession

from app.projects import service as projects_service
from app.projects.models import Project
from app.projects.pattern import Pattern, TrackId
from app.rooms.room import Member, Room
from app.rooms.tickets import Seat, TicketOffice
from app.sounds.schemas import SoundInfo

MAX_CONNECTIONS = 100
SAVE_DELAY_SECONDS = 1
SAVE_RETRY_SECONDS = 5
SHUTDOWN_TIMEOUT_SECONDS = 8

logger = logging.getLogger(__name__)


def _describe_sounds(project: Project) -> dict[TrackId, SoundInfo]:
    return {track: SoundInfo.model_validate(sound) for track, sound in project.sounds.items()}


class Lobby:
    """Opens each room with its first person, saves it, and closes it after the last one leaves.

    A room is in the memory of this process, so there can only be one instance of the API.
    """

    def __init__(self, engine: AsyncEngine) -> None:
        self.tickets = TicketOffice()
        self.connection_count = 0
        self._engine = engine
        self._rooms: dict[UUID, Room] = {}
        self._opening: dict[UUID, asyncio.Task[Room]] = {}
        self._saving: dict[UUID, asyncio.Task[None]] = {}
        # Set when a room cannot wait for its next save, because nobody is left in it.
        self._hurry: dict[UUID, asyncio.Event] = {}

    async def join(self, seat: Seat, client: UUID) -> tuple[Room, Member | None]:
        """Raise `ProjectNotFound` if it was deleted after giving the ticket."""
        room = self._rooms.get(seat.project_id) or await self._open(seat.project_id)
        member = room.join(seat, client)
        self._hurry[room.project_id].clear()
        return room, member

    def leave(self, room: Room, member: Member) -> None:
        room.leave(member)
        self._close_if_empty(room)

    def save_soon(self, room: Room) -> None:
        if room.has_unsaved_changes and room.project_id not in self._saving:
            self._saving[room.project_id] = asyncio.create_task(self._save_until_done(room))

    def rename(self, project_id: UUID, name: str) -> None:
        if room := self._rooms.get(project_id):
            room.rename(name)

    def change_sounds(self, project: Project) -> None:
        if room := self._rooms.get(project.id):
            room.change_sounds(_describe_sounds(project))

    def remove_sound(self, sound_id: UUID) -> None:
        """For a sound that is not in the database any more."""
        for room in self._rooms.values():
            room.remove_sound(sound_id)

    def remove_guests(self, project_id: UUID) -> None:
        self.tickets.cancel_guests(project_id)
        if room := self._rooms.get(project_id):
            room.dismiss_guests()
            self._close_if_empty(room)

    def remove_project(self, project_id: UUID) -> None:
        if room := self._rooms.get(project_id):
            self._forget(room)

    async def shut_down(self) -> None:
        for hurry in self._hurry.values():
            hurry.set()
        if self._saving:
            await asyncio.wait(self._saving.values(), timeout=SHUTDOWN_TIMEOUT_SECONDS)

    async def _open(self, project_id: UUID) -> Room:
        # People who arrive at once wait for the same room, instead of opening one each.
        if project_id not in self._opening:
            self._opening[project_id] = asyncio.create_task(self._load(project_id))
        return await self._opening[project_id]

    async def _load(self, project_id: UUID) -> Room:
        try:
            async with AsyncSession(self._engine) as db:
                project = await projects_service.get_project_of_room(db, project_id)
            room = Room(
                project_id,
                project.name,
                Pattern.model_validate(project.pattern),
                _describe_sounds(project),
            )
            self._rooms[project_id] = room
            self._hurry[project_id] = asyncio.Event()
            return room
        finally:
            del self._opening[project_id]

    def _close_if_empty(self, room: Room) -> None:
        if room.members or self._rooms.get(room.project_id) is not room:
            return
        self._hurry[room.project_id].set()
        # Otherwise it closes once it is saved.
        if room.project_id not in self._saving:
            del self._rooms[room.project_id], self._hurry[room.project_id]

    def _forget(self, room: Room) -> None:
        """For a project that is not in the database any more."""
        room.has_unsaved_changes = False
        room.dismiss_everyone()
        self._close_if_empty(room)

    async def _save_until_done(self, room: Room) -> None:
        try:
            while room.has_unsaved_changes:
                with suppress(TimeoutError):
                    async with asyncio.timeout(SAVE_DELAY_SECONDS):
                        await self._hurry[room.project_id].wait()
                try:
                    await self._save(room)
                except (SQLAlchemyError, OSError):
                    logger.exception("Could not save the room of project %s", room.project_id)
                    room.has_unsaved_changes = True
                    await asyncio.sleep(SAVE_RETRY_SECONDS)
        finally:
            del self._saving[room.project_id]
        self._close_if_empty(room)

    async def _save(self, room: Room) -> None:
        # Changes that arrive during the query belong to the next one.
        room.has_unsaved_changes = False
        numbers = dict(room.last_numbers)
        async with AsyncSession(self._engine) as db:
            is_saved = await projects_service.save_pattern(db, room.project_id, room.pattern)
        if is_saved:
            room.confirm_saved(numbers)
        else:
            self._forget(room)
