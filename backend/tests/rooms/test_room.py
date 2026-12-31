import json
from typing import Any
from uuid import UUID, uuid4

from app.projects.changes import TempoChange
from app.projects.pattern import Pattern
from app.rooms.room import MAX_PEOPLE, MAX_WAITING_MESSAGES, Member, Room
from app.rooms.schemas import Place
from app.rooms.tickets import Seat
from tests.projects.pattern_cases import PATTERN

PROJECT_ID = uuid4()
OWNER = Seat(PROJECT_ID, is_owner=True, username="ana")
GUEST = Seat(PROJECT_ID, is_owner=False, username=None)


def create_room() -> Room:
    return Room(PROJECT_ID, "Night bus", Pattern.model_validate(PATTERN), {})


def join(room: Room, seat: Seat = GUEST, client: UUID | None = None) -> Member:
    member = room.join(seat, client or uuid4())
    assert member is not None
    return member


def read(member: Member) -> list[Any]:
    """Take what is waiting for someone. The end of the connection is `None`."""
    waiting = [member.outbox.get_nowait() for _ in range(member.outbox.qsize())]
    return [message and json.loads(message) for message in waiting]


def get_types(member: Member) -> list[str | None]:
    return [message and message["type"] for message in read(member)]


def set_tempo(tempo: int) -> TempoChange:
    return TempoChange(type="tempo", tempo=tempo)


def test_welcomes_each_person_and_tells_the_rest() -> None:
    room = create_room()
    ana = join(room, OWNER)
    read(ana)

    guest = join(room)

    (welcome,) = read(guest)
    assert welcome["type"] == "welcome"
    assert (welcome["name"], welcome["pattern"]) == ("Night bus", PATTERN)
    assert (welcome["you"], welcome["lastNumber"]) == (guest.person.id, 0)
    assert [(p["name"], p["mark"], p["isOwner"]) for p in welcome["people"]] == [
        ("ana", 0, True),
        ("Guest 1", 1, False),
    ]
    assert read(ana) == [{"type": "people", "people": welcome["people"]}]


def test_the_next_person_takes_the_free_name_and_mark() -> None:
    room = create_room()
    first, second, _third = join(room), join(room), join(room)
    room.leave(second)
    read(first)

    fourth = join(room)

    assert (fourth.person.name, fourth.person.mark) == ("Guest 2", 1)
    assert fourth.person.id != second.person.id


def test_a_full_room_lets_nobody_else_in() -> None:
    room = create_room()
    members = [join(room) for _ in range(MAX_PEOPLE)]

    assert room.join(GUEST, uuid4()) is None

    room.leave(members[0])
    join(room)


def test_sends_each_change_to_everyone_in_the_same_order() -> None:
    room = create_room()
    ana, guest = join(room, OWNER), join(room)
    read(ana)
    read(guest)

    room.change(ana, 1, set_tempo(90))
    room.change(guest, 1, set_tempo(80))

    received = read(ana)
    assert received == read(guest)
    assert [(m["by"], m["number"], m["change"]["tempo"]) for m in received] == [
        (ana.person.id, 1, 90),
        (guest.person.id, 1, 80),
    ]
    assert room.pattern.tempo == 80


def test_ignores_a_change_that_it_already_has() -> None:
    room = create_room()
    guest = join(room)
    room.change(guest, 1, set_tempo(90))
    room.change(guest, 2, set_tempo(80))
    read(guest)

    room.change(guest, 1, set_tempo(90))

    assert room.pattern.tempo == 80
    assert read(guest) == []


def test_a_page_that_comes_back_takes_the_place_of_its_lost_connection() -> None:
    room = create_room()
    page = uuid4()
    lost = join(room, client=page)
    room.change(lost, 5, set_tempo(90))
    read(lost)

    back = join(room, client=page)

    (welcome,) = read(back)
    assert welcome["lastNumber"] == 5
    assert (back.person.name, back.person.mark) == (lost.person.name, lost.person.mark)
    assert room.members == [back]
    assert read(lost) == [None]


def test_says_what_is_saved_only_to_who_changed_it() -> None:
    room = create_room()
    ana, guest = join(room, OWNER), join(room)
    room.change(ana, 3, set_tempo(90))
    read(ana)
    read(guest)

    room.confirm_saved(dict(room.last_numbers))

    assert read(ana) == [{"type": "saved", "number": 3}]
    assert read(guest) == []


def test_says_what_was_saved_while_a_page_was_away() -> None:
    room = create_room()
    page = uuid4()
    join(room, OWNER)
    away = join(room, client=page)
    room.change(away, 1, set_tempo(90))
    room.leave(away)
    room.confirm_saved(dict(room.last_numbers))

    back = join(room, client=page)

    assert read(back)[1:] == [{"type": "saved", "number": 1}]


def test_shows_where_each_person_is() -> None:
    room = create_room()
    ana, guest = join(room, OWNER), join(room)
    read(ana)
    read(guest)
    place = {"section": "bass", "cell": {"row": 2, "step": 4}}

    room.move(guest, Place.model_validate(place))

    assert read(ana) == [{"type": "place", "by": guest.person.id, "place": place}]
    assert read(guest) == []
    assert read(join(room))[0]["people"][1]["place"] == place


def test_removes_only_the_guests() -> None:
    room = create_room()
    ana, first, second = join(room, OWNER), join(room), join(room)
    for member in (ana, first, second):
        read(member)

    room.dismiss_guests()

    assert room.members == [ana]
    assert read(first)[0] == {"type": "bye", "reason": "removed"}
    assert get_types(second)[-2:] == ["bye", None]
    assert [person["name"] for person in read(ana)[-1]["people"]] == ["ana"]


def test_someone_who_was_removed_changes_nothing_more() -> None:
    room = create_room()
    guest = join(room)
    room.dismiss_guests()

    room.change(guest, 1, set_tempo(90))
    room.move(guest, Place(section="drums", cell=None))

    assert room.pattern.tempo == PATTERN["tempo"]
    assert guest.person.place is None


def test_notices_who_does_not_read_their_messages() -> None:
    room = create_room()
    slow, reader = join(room), join(room)

    for number in range(1, MAX_WAITING_MESSAGES + 1):
        room.change(reader, number, set_tempo(90))
        read(reader)

    assert slow.is_too_slow.is_set()
    assert not reader.is_too_slow.is_set()
