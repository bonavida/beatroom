"""Requests that the tests of several domains need."""

from typing import Any

from fastapi.testclient import TestClient
from httpx2 import Response

from tests.projects.pattern_cases import PATTERN
from tests.sounds.files import create_wav


def sign_up(client: TestClient, username: str) -> None:
    client.cookies.clear()
    credentials = {"username": username, "password": "correct horse"}
    assert client.post("/api/users", json=credentials).status_code == 201


def create_project(client: TestClient, name: str = "Night bus") -> dict[str, Any]:
    response = client.post("/api/projects", json={"name": name, "pattern": PATTERN})
    assert response.status_code == 201
    project: dict[str, Any] = response.json()
    return project


def post_sound(client: TestClient, name: str = "Door", file: bytes | None = None) -> Response:
    content = create_wav() if file is None else file
    return client.post("/api/sounds", params={"name": name}, content=content)


def add_sound(client: TestClient, name: str = "Door") -> dict[str, Any]:
    response = post_sound(client, name)
    assert response.status_code == 201
    sound: dict[str, Any] = response.json()
    return sound
