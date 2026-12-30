"""Requests that the tests of several domains need."""

from typing import Any

from fastapi.testclient import TestClient

from tests.projects.pattern_cases import PATTERN


def sign_up(client: TestClient, username: str) -> None:
    client.cookies.clear()
    credentials = {"username": username, "password": "correct horse"}
    assert client.post("/api/users", json=credentials).status_code == 201


def create_project(client: TestClient, name: str = "Night bus") -> dict[str, Any]:
    response = client.post("/api/projects", json={"name": name, "pattern": PATTERN})
    assert response.status_code == 201
    project: dict[str, Any] = response.json()
    return project
