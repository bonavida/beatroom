"""What happens while the database is working, which needs control over when it answers."""

import asyncio
import json
from collections.abc import Awaitable, Callable
from types import SimpleNamespace
from uuid import UUID, uuid4

import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings
from app.core.db import create_engine
from app.projects import service as projects_service
from app.projects.changes import TempoChange
from app.projects.pattern import Pattern
from app.rooms import lobby as lobby_module
from app.rooms.lobby import Lobby
from app.rooms.room import Member, Room
from app.rooms.tickets import Seat
from tests.projects.pattern_cases import PATTERN

SEAT = Seat(uuid4(), is_owner=True, username="ana")


class Database:
    """Takes the place of the queries of a room. Each save waits until the test answers it."""

    def __init__(self) -> None:
        self.load_count = 0
        self.saved_tempos: list[int] = []
        self._answers: asyncio.Queue[bool] = asyncio.Queue()

    def answer(self, is_found: bool = True) -> None:
        self._answers.put_nowait(is_found)

    async def load(self, _db: AsyncSession, _project_id: UUID) -> object:
        self.load_count += 1
        await asyncio.sleep(0)
        return SimpleNamespace(name="Night bus", pattern=PATTERN, sounds={})

    async def save(self, _db: AsyncSession, _project_id: UUID, pattern: Pattern) -> bool:
        self.saved_tempos.append(pattern.tempo)
        return await self._answers.get()


@pytest.fixture
def run(monkeypatch: pytest.MonkeyPatch) -> Callable[..., None]:
    def run_scenario(
        scenario: Callable[[Lobby, Database], Awaitable[None]], save_delay: float = 0
    ) -> None:
        async def main() -> None:
            database = Database()
            monkeypatch.setattr(projects_service, "get_project_of_room", database.load)
            monkeypatch.setattr(projects_service, "save_pattern", database.save)
            monkeypatch.setattr(lobby_module, "SAVE_DELAY_SECONDS", save_delay)
            # It never connects, because the queries are not real.
            await scenario(Lobby(create_engine(Settings())), database)

        asyncio.run(main())

    return run_scenario


async def join(lobby: Lobby) -> tuple[Room, Member]:
    room, member = await lobby.join(SEAT, uuid4())
    assert member is not None
    return room, member


def set_tempo(lobby: Lobby, room: Room, member: Member, number: int, tempo: int) -> None:
    room.change(member, number, TempoChange(type="tempo", tempo=tempo))
    lobby.save_soon(room)


async def settle() -> None:
    """Let everything that does not wait for the test finish."""
    await asyncio.sleep(0.02)


def read_saved_numbers(member: Member) -> list[int]:
    waiting = [member.outbox.get_nowait() for _ in range(member.outbox.qsize())]
    messages = [json.loads(message) for message in waiting if message]
    return [message["number"] for message in messages if message["type"] == "saved"]


def test_people_who_arrive_at_once_share_the_room(run: Callable[..., None]) -> None:
    async def scenario(lobby: Lobby, database: Database) -> None:
        [(first, _), (second, _)] = await asyncio.gather(join(lobby), join(lobby))

        assert first is second
        assert database.load_count == 1

    run(scenario)


def test_a_change_during_a_save_waits_for_the_next_one(run: Callable[..., None]) -> None:
    async def scenario(lobby: Lobby, database: Database) -> None:
        room, member = await join(lobby)
        set_tempo(lobby, room, member, 1, 90)
        await settle()
        set_tempo(lobby, room, member, 2, 80)

        database.answer()
        await settle()
        assert read_saved_numbers(member) == [1]

        database.answer()
        await settle()
        assert read_saved_numbers(member) == [2]
        assert database.saved_tempos == [90, 80]

    run(scenario)


def test_saves_at_once_and_closes_when_the_last_one_leaves(run: Callable[..., None]) -> None:
    async def scenario(lobby: Lobby, database: Database) -> None:
        room, member = await join(lobby)
        set_tempo(lobby, room, member, 1, 90)
        await settle()
        assert database.saved_tempos == []

        lobby.leave(room, member)
        await settle()
        assert database.saved_tempos == [90]

        database.answer()
        await settle()
        assert (await join(lobby))[0] is not room

    run(scenario, save_delay=60)


def test_someone_who_comes_back_during_the_last_save_keeps_the_room(
    run: Callable[..., None],
) -> None:
    async def scenario(lobby: Lobby, database: Database) -> None:
        room, member = await join(lobby)
        set_tempo(lobby, room, member, 1, 90)
        lobby.leave(room, member)
        await settle()

        same_room, member = await join(lobby)
        assert same_room is room
        set_tempo(lobby, room, member, 1, 80)
        database.answer()
        await settle()

        # It is not in a hurry any more, so the new change waits like any other.
        assert database.saved_tempos == [90]
        assert (await join(lobby))[0] is room

    run(scenario, save_delay=60)


def test_closes_the_room_of_a_project_that_is_gone(run: Callable[..., None]) -> None:
    async def scenario(lobby: Lobby, database: Database) -> None:
        room, member = await join(lobby)
        set_tempo(lobby, room, member, 1, 90)

        database.answer(is_found=False)
        await settle()

        assert room.members == []
        assert (await join(lobby))[0] is not room

    run(scenario)
