from typing import Any
from uuid import uuid4

import pytest
from fastapi import WebSocketDisconnect
from fastapi.testclient import TestClient

from app.main import create_app
from app.projects import service as projects_service
from app.rooms import lobby, router
from app.rooms.room import MAX_PEOPLE
from tests.projects.pattern_cases import PATTERN, change_pattern
from tests.requests import create_project, sign_up
from tests.rooms.visitor import (
    Visitor,
    get_guest_ticket,
    get_owner_ticket,
    invite,
    visit,
)

SLOWER: dict[str, Any] = {"type": "tempo", "tempo": 70}
FASTER: dict[str, Any] = {"type": "tempo", "tempo": 140}


@pytest.fixture(autouse=True)
def save_at_once(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(lobby, "SAVE_DELAY_SECONDS", 0.01)
    monkeypatch.setattr(lobby, "SAVE_RETRY_SECONDS", 0.01)


@pytest.fixture
def owner(client: TestClient) -> TestClient:
    sign_up(client, "ana")
    return client


@pytest.fixture
def project(owner: TestClient) -> dict[str, Any]:
    return create_project(owner)


def get_pattern(client: TestClient, project: dict[str, Any]) -> Any:
    return client.get(f"/api/projects/{project['id']}").json()["pattern"]


def expect_end(visitor: Visitor) -> None:
    with pytest.raises(WebSocketDisconnect):
        visitor.read()


def test_two_people_change_the_same_beat(owner: TestClient, project: dict[str, Any]) -> None:
    token = invite(owner, project)
    with visit(owner, get_owner_ticket(owner, project)) as ana:
        owner.cookies.clear()
        with visit(owner, get_guest_ticket(owner, token)) as guest:
            welcome = guest.read()
            assert (welcome["name"], welcome["pattern"]) == ("Night bus", PATTERN)
            assert [(p["name"], p["isOwner"]) for p in welcome["people"]] == [
                ("ana", True),
                ("Guest 1", False),
            ]
            ana.catch_up()

            guest.change(1, FASTER)
            assert ana.read() == {
                "type": "change",
                "by": welcome["you"],
                "number": 1,
                "change": FASTER,
            }
            assert guest.read_until("saved")[-1] == {"type": "saved", "number": 1}

        assert ana.read()["type"] == "people"


def test_what_is_saved_is_in_the_database(owner: TestClient, project: dict[str, Any]) -> None:
    with visit(owner, get_owner_ticket(owner, project)) as ana:
        ana.change(1, FASTER)
        ana.read_until("saved")

        assert get_pattern(owner, project) == change_pattern("tempo", 140)
        [listed] = owner.get("/api/projects").json()
        assert listed["updatedAt"] > project["updatedAt"]


def test_shutting_down_saves_what_was_missing(
    owner: TestClient, project: dict[str, Any], monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(lobby, "SAVE_DELAY_SECONDS", 60)
    session = owner.cookies["session"]
    page = uuid4()

    # A server of its own, to stop it.
    with TestClient(create_app(), base_url="https://testserver") as first_server:
        first_server.cookies.set("session", session)
        with visit(first_server, get_owner_ticket(first_server, project), page) as ana:
            ana.change(1, FASTER)
            ana.catch_up()
            assert get_pattern(first_server, project) == PATTERN

    with visit(owner, get_owner_ticket(owner, project), page) as ana:
        welcome = ana.read()
        assert welcome["pattern"] == change_pattern("tempo", 140)
        # It is another room, which does not know the page. It will send its change again.
        assert welcome["lastNumber"] == 0


def test_tries_again_when_it_cannot_save(
    owner: TestClient, project: dict[str, Any], monkeypatch: pytest.MonkeyPatch
) -> None:
    save_pattern = projects_service.save_pattern
    failures = [OSError("The database is not there"), OSError("Still not there")]

    async def fail_at_first(*args: Any) -> bool:
        if failures:
            raise failures.pop()
        return await save_pattern(*args)

    monkeypatch.setattr(projects_service, "save_pattern", fail_at_first)

    with visit(owner, get_owner_ticket(owner, project)) as ana:
        ana.change(1, FASTER)
        ana.read_until("saved")

    assert failures == []
    assert get_pattern(owner, project)["tempo"] == 140


def test_a_page_that_comes_back_continues_where_it_was(
    owner: TestClient, project: dict[str, Any]
) -> None:
    token, page = invite(owner, project), uuid4()
    with visit(owner, get_guest_ticket(owner, token)) as other:
        with visit(owner, get_owner_ticket(owner, project), page) as ana:
            ana.change(1, FASTER)
            ana.catch_up()
        other.change(1, SLOWER)
        other.catch_up()

        with visit(owner, get_owner_ticket(owner, project), page) as ana:
            assert ana.read()["lastNumber"] == 1
            ana.change(1, FASTER)
            ana.catch_up()

        other.read_until("saved")
    with visit(owner, get_owner_ticket(owner, project)) as ana:
        assert ana.read()["pattern"]["tempo"] == 70


@pytest.mark.parametrize("ticket", ["made-up", "used"])
def test_a_ticket_that_does_not_work(
    owner: TestClient, project: dict[str, Any], ticket: str
) -> None:
    if ticket == "used":
        ticket = get_owner_ticket(owner, project)
        with visit(owner, ticket) as ana:
            ana.read()

    with visit(owner, ticket) as visitor:
        expect_end(visitor)


def test_turning_off_the_link_removes_the_guests(
    owner: TestClient, project: dict[str, Any]
) -> None:
    token = invite(owner, project)
    unused_ticket = get_guest_ticket(owner, token)
    owner_session = owner.cookies["session"]
    owner.cookies.clear()
    with visit(owner, get_guest_ticket(owner, token)) as guest:
        guest.catch_up()
        owner.cookies.set("session", owner_session)
        with visit(owner, get_owner_ticket(owner, project)) as ana:
            ana.catch_up()

            assert owner.delete(f"/api/projects/{project['id']}/invite").status_code == 204

            assert guest.read_until("bye")[-1]["reason"] == "removed"
            expect_end(guest)
            assert [person["name"] for person in ana.read()["people"]] == ["ana"]

    assert owner.post(f"/api/invites/{token}/ticket").status_code == 404
    assert invite(owner, project) != token
    # This one was of the owner, who opened the link while signed in.
    with visit(owner, unused_ticket) as ana:
        assert ana.read()["type"] == "welcome"


def test_a_guest_ticket_dies_with_the_link(owner: TestClient, project: dict[str, Any]) -> None:
    token = invite(owner, project)
    session = owner.cookies["session"]
    owner.cookies.clear()
    ticket = get_guest_ticket(owner, token)
    owner.cookies.set("session", session)

    owner.delete(f"/api/projects/{project['id']}/invite")

    with visit(owner, ticket) as guest:
        expect_end(guest)


def test_a_guest_with_an_account_keeps_their_name(
    owner: TestClient, project: dict[str, Any]
) -> None:
    token = invite(owner, project)
    sign_up(owner, "leo")

    with visit(owner, get_guest_ticket(owner, token)) as leo:
        [person] = leo.read()["people"]

    assert (person["name"], person["isOwner"]) == ("leo", False)


def test_inviting_twice_keeps_the_link(owner: TestClient, project: dict[str, Any]) -> None:
    assert invite(owner, project) == invite(owner, project)


def test_deleting_the_project_closes_its_room(owner: TestClient, project: dict[str, Any]) -> None:
    unused_ticket = get_owner_ticket(owner, project)
    with visit(owner, get_owner_ticket(owner, project)) as ana:
        ana.catch_up()

        owner.delete(f"/api/projects/{project['id']}")

        assert ana.read() == {"type": "bye", "reason": "deleted"}
        expect_end(ana)

    with visit(owner, unused_ticket) as ana:
        assert ana.read() == {"type": "bye", "reason": "deleted"}


def test_everyone_sees_the_new_name(owner: TestClient, project: dict[str, Any]) -> None:
    with visit(owner, get_owner_ticket(owner, project)) as ana:
        ana.catch_up()

        owner.patch(f"/api/projects/{project['id']}", json={"name": "Day bus"})

        assert ana.read() == {"type": "renamed", "name": "Day bus"}
        with visit(owner, get_owner_ticket(owner, project)) as other_tab:
            assert other_tab.read()["name"] == "Day bus"


def test_a_full_room_says_so(owner: TestClient, project: dict[str, Any]) -> None:
    def fill(people: int) -> None:
        if people:
            with visit(owner, get_owner_ticket(owner, project)) as visitor:
                visitor.read()
                fill(people - 1)
            return
        with visit(owner, get_owner_ticket(owner, project)) as one_more:
            assert one_more.read() == {"type": "bye", "reason": "full"}
            expect_end(one_more)

    fill(MAX_PEOPLE)


@pytest.mark.parametrize(
    "text",
    [
        "not json",
        '{"type": "dance"}',
        '{"type": "change", "number": 1, "change": {"type": "tempo", "tempo": 1000}}',
        '{"type": "place", "place": {"section": "bass", "cell": {"row": 8, "step": 0}}}',
        b"bytes",
    ],
)
def test_ends_with_a_message_that_it_does_not_understand(
    owner: TestClient, project: dict[str, Any], text: str | bytes
) -> None:
    with visit(owner, get_owner_ticket(owner, project)) as ana:
        ana.read()
        if isinstance(text, bytes):
            ana.send_bytes(text)
        else:
            ana.send_text(text)

        assert ana.read() == {"type": "bye", "reason": "outdated"}
        expect_end(ana)
    assert get_pattern(owner, project) == PATTERN


def test_the_first_message_has_to_be_the_ticket(client: TestClient) -> None:
    with client.websocket_connect("/api/room") as socket:
        visitor = Visitor(socket)
        visitor.send({"type": "ping"})

        assert visitor.read() == {"type": "bye", "reason": "outdated"}


def test_does_not_wait_forever_for_the_ticket(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(router, "JOIN_TIMEOUT_SECONDS", 0.01)

    with client.websocket_connect("/api/room") as socket:
        expect_end(Visitor(socket))


def test_limits_the_connections_and_frees_them(
    owner: TestClient, project: dict[str, Any], monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(router, "MAX_CONNECTIONS", 1)
    with visit(owner, get_owner_ticket(owner, project)) as ana:
        ana.read()
        with visit(owner, "anything") as one_more:
            expect_end(one_more)

    with visit(owner, get_owner_ticket(owner, project)) as ana:
        assert ana.read()["type"] == "welcome"
