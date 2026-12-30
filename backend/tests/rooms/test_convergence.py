"""Several people make random changes at once, and some of them lose the connection."""

import random
from typing import Any
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from pydantic import TypeAdapter

from app.main import create_app
from app.projects.changes import PatternChange, apply_change
from app.projects.pattern import Pattern
from app.rooms import lobby
from tests.projects.pattern_cases import PATTERN
from tests.requests import create_project, sign_up
from tests.rooms.visitor import Message, Visitor, get_owner_ticket, visit

ROUNDS = 40

changes: TypeAdapter[PatternChange] = TypeAdapter(PatternChange)


def create_change(dice: random.Random) -> Message:
    step = dice.randrange(16)
    return dice.choice(
        [
            {"type": "step", "track": "kick", "step": step, "isOn": dice.random() < 0.5},
            {"type": "note", "track": "lead", "step": step, "note": dice.choice([None, 0, 7])},
            {"type": "volume", "track": "bass", "volume": dice.random()},
            {"type": "tempo", "tempo": dice.randint(60, 200)},
            {"type": "clear"},
            {"type": "restore", "pattern": PATTERN},
        ]
    )


class Screen:
    """The pattern as one page sees it, only with what the room tells it."""

    def __init__(self, visitor: Visitor) -> None:
        self.visitor = visitor
        self.pattern = Pattern.model_validate(visitor.read()["pattern"])

    def catch_up(self) -> dict[str, Any]:
        for message in self.visitor.catch_up():
            if message["type"] == "change":
                change = changes.validate_python(message["change"])
                self.pattern = apply_change(self.pattern, change)
        return self.pattern.model_dump(mode="json", by_alias=True)


@pytest.mark.parametrize("seed", range(3))
def test_every_screen_ends_up_like_the_database(
    client: TestClient, seed: int, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(lobby, "SAVE_DELAY_SECONDS", 0.01)
    dice = random.Random(seed)  # noqa: S311
    sign_up(client, "ana")
    project = create_project(client)

    # A server of its own, because stopping it saves everything.
    with TestClient(create_app(), base_url="https://testserver", cookies=client.cookies) as server:
        patterns = play(server, project, dice)

    assert patterns[0] == patterns[1]
    assert patterns[0] != PATTERN
    assert client.get(f"/api/projects/{project['id']}").json()["pattern"] == patterns[0]


def play(client: TestClient, project: dict[str, Any], dice: random.Random) -> list[Message]:
    """Return the pattern of each screen that stayed until the end."""
    lost_page, lost_number = uuid4(), 0
    with (
        visit(client, get_owner_ticket(client, project)) as first,
        visit(client, get_owner_ticket(client, project)) as second,
    ):
        screens = [Screen(first), Screen(second)]
        for number in range(1, ROUNDS + 1):
            for screen in screens:
                screen.visitor.change(number, create_change(dice))
            if number % 10 == 0:
                # Someone who comes, changes something and is gone at once.
                with visit(client, get_owner_ticket(client, project), lost_page) as lost:
                    assert lost.read()["lastNumber"] == lost_number
                    lost_number += 1
                    lost.change(lost_number, create_change(dice))
                    lost.catch_up()

        return [screen.catch_up() for screen in screens]
