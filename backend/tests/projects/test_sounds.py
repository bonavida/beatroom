"""The sounds of a beat: who chooses them, and who can hear them."""

from collections.abc import Callable
from typing import Any
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from tests.projects.pattern_cases import PATTERN
from tests.requests import add_sound, create_project, sign_up
from tests.rooms.visitor import get_guest_ticket, get_owner_ticket, invite, visit

type Json = dict[str, Any]


@pytest.fixture
def owner(client: TestClient) -> TestClient:
    sign_up(client, "ana")
    return client


@pytest.fixture
def project(owner: TestClient) -> Json:
    return create_project(owner)


@pytest.fixture
def door(owner: TestClient) -> Json:
    return add_sound(owner, "Door")


def choose(client: TestClient, project: Json, track: str, sound: Json) -> Json:
    url = f"/api/projects/{project['id']}/sounds/{track}"
    response = client.put(url, json={"soundId": sound["id"]})
    assert response.status_code == 200
    changed: Json = response.json()
    return changed


def share(client: TestClient, project: Json) -> str:
    return f"shared/{client.put(f'/api/projects/{project["id"]}/share').json()['shareToken']}"


def let_in(client: TestClient, project: Json) -> str:
    return f"invites/{invite(client, project)}"


def get_sounds(client: TestClient, project: Json) -> Any:
    return client.get(f"/api/projects/{project['id']}").json()["sounds"]


def hear(client: TestClient, link: str, sound: Json) -> int:
    return client.get(f"/api/{link}/sounds/{sound['id']}/audio").status_code


def test_chooses_the_sound_of_each_track(owner: TestClient, project: Json, door: Json) -> None:
    glass = add_sound(owner, "Glass")

    choose(owner, project, "snare", door)
    choose(owner, project, "closedHat", glass)
    changed = choose(owner, project, "snare", glass)

    assert changed["sounds"] == {"snare": glass, "closedHat": glass}
    assert owner.get(f"/api/projects/{project['id']}").json() == changed
    assert owner.get("/api/projects").json() == [changed]
    assert changed["updatedAt"] > project["updatedAt"]


def test_goes_back_to_the_sound_of_the_kit(owner: TestClient, project: Json, door: Json) -> None:
    choose(owner, project, "snare", door)
    choose(owner, project, "kick", door)
    url = f"/api/projects/{project['id']}/sounds/snare"

    assert owner.delete(url).json()["sounds"] == {"kick": door}
    # It already was.
    assert owner.delete(url).json()["sounds"] == {"kick": door}


def test_a_melody_has_no_sounds(owner: TestClient, project: Json, door: Json) -> None:
    url = f"/api/projects/{project['id']}/sounds/bass"

    assert owner.put(url, json={"soundId": door["id"]}).status_code == 422


def test_only_uses_sounds_of_the_owner(owner: TestClient, door: Json) -> None:
    sign_up(owner, "leo")
    project = create_project(owner)
    url = f"/api/projects/{project['id']}/sounds/kick"

    for sound_id in [door["id"], str(uuid4())]:
        assert owner.put(url, json={"soundId": sound_id}).status_code == 404
        copy = {"name": "Copy", "pattern": PATTERN, "sounds": {"kick": sound_id}}
        assert owner.post("/api/projects", json=copy).status_code == 404

    assert owner.get("/api/projects").json() == [project]


def test_a_copy_of_a_beat_keeps_its_sounds(owner: TestClient, project: Json, door: Json) -> None:
    sound_ids = {"kick": door["id"], "snare": door["id"]}
    body = {"name": "Copy", "pattern": PATTERN, "sounds": sound_ids}

    response = owner.post("/api/projects", json=body)

    assert response.status_code == 201
    copy = response.json()
    assert copy["sounds"] == {"kick": door, "snare": door}
    assert owner.delete(f"/api/projects/{copy['id']}").status_code == 204
    assert owner.get("/api/sounds").json() == [door | {"projectCount": 0}]


def test_deleting_a_sound_gives_its_tracks_back(
    owner: TestClient, project: Json, door: Json
) -> None:
    glass = add_sound(owner, "Glass")
    other = create_project(owner, "Day bus")
    choose(owner, project, "kick", door)
    choose(owner, project, "snare", door)
    choose(owner, project, "clap", glass)
    choose(owner, other, "kick", door)
    # How many beats, and not how many tracks.
    assert [sound["projectCount"] for sound in owner.get("/api/sounds").json()] == [2, 1]

    owner.delete(f"/api/sounds/{door['id']}")

    assert get_sounds(owner, project) == {"clap": glass}
    assert get_sounds(owner, other) == {}


@pytest.mark.parametrize("open_link", [share, let_in])
def test_a_link_lets_hear_only_what_the_beat_uses(
    owner: TestClient,
    project: Json,
    door: Json,
    open_link: Callable[[TestClient, Json], str],
) -> None:
    glass = add_sound(owner, "Glass")
    choose(owner, project, "kick", door)
    link = open_link(owner, project)
    session = owner.cookies["session"]
    owner.cookies.clear()

    audio = owner.get(f"/api/{link}/sounds/{door['id']}/audio")
    assert audio.headers["Content-Type"] == "audio/wav"
    assert audio.headers["Cache-Control"].startswith("private")
    assert hear(owner, link, glass) == 404
    assert hear(owner, link, {"id": uuid4()}) == 404
    # The link is what gives access, and not knowing the id.
    assert owner.get(f"/api/sounds/{door['id']}/audio").status_code == 401

    owner.cookies.set("session", session)
    choose(owner, project, "kick", glass)
    assert hear(owner, link, door) == 404
    assert hear(owner, link, glass) == 200


@pytest.mark.parametrize(
    ("open_link", "route"), [(share, "share"), (let_in, "invite")], ids=["share", "invite"]
)
def test_a_link_that_was_turned_off_lets_hear_nothing(
    owner: TestClient,
    project: Json,
    door: Json,
    open_link: Callable[[TestClient, Json], str],
    route: str,
) -> None:
    choose(owner, project, "kick", door)
    link = open_link(owner, project)
    assert hear(owner, link, door) == 200

    owner.delete(f"/api/projects/{project['id']}/{route}")

    assert hear(owner, link, door) == 404


def test_whoever_opens_the_link_knows_the_sounds(
    owner: TestClient, project: Json, door: Json
) -> None:
    choose(owner, project, "kick", door)
    link = share(owner, project)
    owner.cookies.clear()

    assert owner.get(f"/api/{link}").json()["sounds"] == {"kick": door}


def test_everyone_in_the_room_gets_the_new_sounds(
    owner: TestClient, project: Json, door: Json
) -> None:
    choose(owner, project, "clap", door)
    glass = add_sound(owner, "Glass")
    ticket = get_guest_ticket(owner, invite(owner, project))
    with visit(owner, ticket) as guest:
        assert guest.read()["sounds"] == {"clap": door}

        choose(owner, project, "kick", glass)
        assert guest.read() == {"type": "sounds", "sounds": {"clap": door, "kick": glass}}

        owner.delete(f"/api/projects/{project['id']}/sounds/kick")
        assert guest.read() == {"type": "sounds", "sounds": {"clap": door}}

        # Not in this beat, so there is nothing to say.
        owner.delete(f"/api/sounds/{glass['id']}")
        assert guest.catch_up() == []

        owner.delete(f"/api/sounds/{door['id']}")
        assert guest.read() == {"type": "sounds", "sounds": {}}

        with visit(owner, get_owner_ticket(owner, project)) as ana:
            assert ana.read()["sounds"] == {}
