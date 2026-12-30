from typing import Any
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from httpx2 import Response

from app.sounds import service
from app.sounds.service import MAX_SOUNDS
from app.sounds.wav import MAX_FILE_BYTES, MAX_SAMPLES_BYTES
from tests.requests import sign_up
from tests.sounds.files import create_wav

ROUTES = [
    ("GET", "/api/sounds"),
    ("POST", "/api/sounds?name=Door"),
    ("GET", "/api/sounds/{id}/audio"),
    ("DELETE", "/api/sounds/{id}"),
]


def post_sound(client: TestClient, name: str = "Door", file: bytes | None = None) -> Response:
    content = create_wav() if file is None else file
    return client.post("/api/sounds", params={"name": name}, content=content)


def add_sound(client: TestClient, name: str = "Door") -> dict[str, Any]:
    response = post_sound(client, name)
    assert response.status_code == 201
    sound: dict[str, Any] = response.json()
    return sound


@pytest.fixture
def owner(client: TestClient) -> TestClient:
    sign_up(client, "ana")
    return client


def test_adds_a_sound_and_plays_it(owner: TestClient) -> None:
    longest = create_wav(bytes(range(200)) * (MAX_SAMPLES_BYTES // 200))
    response = post_sound(owner, "  Door ", longest)
    sound = response.json()

    assert response.status_code == 201
    assert sound == {"id": sound["id"], "name": "Door"}
    audio = owner.get(f"/api/sounds/{sound['id']}/audio")
    assert audio.content == longest
    assert audio.headers["Content-Type"] == "audio/wav"
    assert audio.headers["X-Content-Type-Options"] == "nosniff"


def test_only_the_browser_keeps_a_sound(owner: TestClient) -> None:
    sound = add_sound(owner)

    found = owner.get(f"/api/sounds/{sound['id']}/audio")
    missing = owner.get(f"/api/sounds/{uuid4()}/audio")

    assert found.headers["Cache-Control"] == "private, max-age=31536000, immutable"
    assert missing.headers["Cache-Control"] == "no-store"


def test_lists_and_deletes_sounds(owner: TestClient) -> None:
    door, glass, keys = (add_sound(owner, name) for name in ["Door", "Glass", "Keys"])
    assert owner.get("/api/sounds").json() == [door, glass, keys]

    assert owner.delete(f"/api/sounds/{glass['id']}").status_code == 204

    assert owner.get("/api/sounds").json() == [door, keys]
    assert owner.get(f"/api/sounds/{glass['id']}/audio").status_code == 404
    assert owner.delete(f"/api/sounds/{glass['id']}").status_code == 404


@pytest.mark.parametrize(
    ("file", "status"),
    [
        (b"not a sound", 400),
        (b"", 400),
        (create_wav(channels=2), 400),
        (create_wav(bytes(MAX_SAMPLES_BYTES + 2)), 400),
        (create_wav(bytes(MAX_FILE_BYTES)), 413),
    ],
    ids=["not audio", "nothing", "another format", "too long", "too large"],
)
def test_rejects_a_file(owner: TestClient, file: bytes, status: int) -> None:
    response = post_sound(owner, file=file)

    assert response.status_code == status
    assert isinstance(response.json()["detail"], str)
    assert owner.get("/api/sounds").json() == []


@pytest.mark.parametrize("name", ["", "   ", "a" * 31, "null \x00 byte"])
def test_rejects_a_name(owner: TestClient, name: str) -> None:
    assert post_sound(owner, name).status_code == 422


def test_limits_the_sounds_of_an_account(owner: TestClient) -> None:
    sounds = [add_sound(owner) for _ in range(MAX_SOUNDS)]
    assert post_sound(owner).status_code == 409

    owner.delete(f"/api/sounds/{sounds[0]['id']}")
    add_sound(owner)

    sign_up(owner, "leo")
    add_sound(owner)


def test_leaves_space_for_the_beats(owner: TestClient, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(service, "MAX_SOUNDS_IN_TOTAL", 2)
    add_sound(owner)
    sign_up(owner, "leo")
    add_sound(owner)

    assert post_sound(owner).status_code == 507


@pytest.mark.parametrize(
    ("method", "path"), [("GET", "/api/sounds/{id}/audio"), ("DELETE", "/api/sounds/{id}")]
)
def test_nobody_else_can_reach_a_sound(owner: TestClient, method: str, path: str) -> None:
    sound = add_sound(owner)
    session = owner.cookies["session"]

    sign_up(owner, "leo")
    of_someone_else = owner.request(method, path.format(id=sound["id"]))
    missing = owner.request(method, path.format(id=uuid4()))

    assert of_someone_else.status_code == missing.status_code == 404
    assert of_someone_else.json() == missing.json()
    assert owner.get("/api/sounds").json() == []
    owner.cookies.clear()
    owner.cookies.set("session", session)
    assert owner.get("/api/sounds").json() == [sound]


@pytest.mark.parametrize(("method", "path"), ROUTES)
def test_asks_to_sign_in(client: TestClient, method: str, path: str) -> None:
    assert client.request(method, path.format(id=uuid4())).status_code == 401
