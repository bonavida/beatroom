from typing import Any
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from app.projects.service import MAX_PROJECTS
from tests.database import execute
from tests.projects.pattern_cases import PATTERN, change_pattern

# Every route that reaches one project by its id.
PROJECT_ROUTES = [
    ("GET", "/api/projects/{id}"),
    ("PATCH", "/api/projects/{id}"),
    ("DELETE", "/api/projects/{id}"),
    ("PUT", "/api/projects/{id}/share"),
    ("DELETE", "/api/projects/{id}/share"),
]


def sign_up(client: TestClient, username: str) -> None:
    client.cookies.clear()
    credentials = {"username": username, "password": "correct horse"}
    assert client.post("/api/users", json=credentials).status_code == 201


def create(client: TestClient, name: str = "Night bus") -> dict[str, Any]:
    response = client.post("/api/projects", json={"name": name, "pattern": PATTERN})
    assert response.status_code == 201
    project: dict[str, Any] = response.json()
    return project


def share(client: TestClient, project: dict[str, Any]) -> str:
    response = client.put(f"/api/projects/{project['id']}/share")
    assert response.status_code == 200
    token: str = response.json()["shareToken"]
    return token


@pytest.fixture
def owner(client: TestClient) -> TestClient:
    sign_up(client, "ana")
    return client


def test_opens_a_project_as_it_was_saved(owner: TestClient) -> None:
    project = create(owner)

    response = owner.get(f"/api/projects/{project['id']}")

    assert response.json() == project
    assert project["name"] == "Night bus"
    assert project["pattern"] == PATTERN
    assert project["shareToken"] is None


def test_lists_the_last_edited_first(owner: TestClient) -> None:
    create(owner, "First")
    second = create(owner, "Second")
    create(owner, "Third")

    owner.patch(f"/api/projects/{second['id']}", json={"name": "Second again"})

    names = [project["name"] for project in owner.get("/api/projects").json()]
    assert names == ["Second again", "Third", "First"]


def test_changes_only_what_it_receives(owner: TestClient) -> None:
    url = f"/api/projects/{create(owner)['id']}"
    faster = change_pattern("tempo", 140)

    renamed = owner.patch(url, json={"name": "  Day bus "}).json()
    edited = owner.patch(url, json={"pattern": faster}).json()

    assert (renamed["name"], renamed["pattern"]) == ("Day bus", PATTERN)
    assert (edited["name"], edited["pattern"]) == ("Day bus", faster)
    assert owner.get(url).json() == edited


def test_deletes_a_project(owner: TestClient) -> None:
    project = create(owner)

    assert owner.delete(f"/api/projects/{project['id']}").status_code == 204

    assert owner.get(f"/api/projects/{project['id']}").status_code == 404
    assert owner.get("/api/projects").json() == []


@pytest.mark.parametrize("name", ["", "   ", "a" * 61, "null \x00 byte"])
def test_rejects_a_name(owner: TestClient, name: str) -> None:
    response = owner.post("/api/projects", json={"name": name, "pattern": PATTERN})

    assert response.status_code == 422


def test_rejects_a_damaged_pattern(owner: TestClient) -> None:
    project = create(owner)
    damaged = {"pattern": change_pattern("tempo", 1000)}

    assert owner.patch(f"/api/projects/{project['id']}", json=damaged).status_code == 422
    assert owner.get(f"/api/projects/{project['id']}").json() == project


def test_limits_the_projects_of_an_account(owner: TestClient) -> None:
    project = create(owner)
    execute(
        "INSERT INTO projects (id, owner_id, name, pattern)"
        " SELECT gen_random_uuid(), owner_id, name, pattern FROM projects,"
        f" generate_series(2, {MAX_PROJECTS})"
    )

    response = owner.post("/api/projects", json={"name": "One more", "pattern": PATTERN})
    assert response.status_code == 409

    owner.delete(f"/api/projects/{project['id']}")
    create(owner)


@pytest.mark.parametrize(("method", "path"), PROJECT_ROUTES)
def test_nobody_else_can_reach_a_project(owner: TestClient, method: str, path: str) -> None:
    project = create(owner)
    share(owner, project)
    body = {"name": "Mine now"} if method == "PATCH" else None
    session = owner.cookies["session"]

    sign_up(owner, "leo")
    of_someone_else = owner.request(method, path.format(id=project["id"]), json=body)
    missing = owner.request(method, path.format(id=uuid4()), json=body)

    assert of_someone_else.status_code == missing.status_code == 404
    assert of_someone_else.json() == missing.json()
    assert owner.get("/api/projects").json() == []
    owner.cookies.clear()
    owner.cookies.set("session", session)
    assert owner.get(f"/api/projects/{project['id']}").json()["name"] == "Night bus"
    assert owner.get("/api/projects").json()[0]["shareToken"] is not None


@pytest.mark.parametrize(
    ("method", "path"), [("GET", "/api/projects"), ("POST", "/api/projects"), *PROJECT_ROUTES]
)
def test_asks_to_sign_in(client: TestClient, method: str, path: str) -> None:
    body = {"name": "Night bus", "pattern": PATTERN} if method in {"POST", "PATCH"} else None

    assert client.request(method, path.format(id=uuid4()), json=body).status_code == 401


def test_a_link_opens_the_latest_version_without_an_account(owner: TestClient) -> None:
    project = create(owner)
    token = share(owner, project)
    owner.patch(f"/api/projects/{project['id']}", json={"name": "Day bus"})
    owner.cookies.clear()

    response = owner.get(f"/api/shared/{token}")

    # Nothing else, such as the id or the owner.
    assert response.json() == {"name": "Day bus", "pattern": PATTERN}


def test_sharing_twice_keeps_the_link(owner: TestClient) -> None:
    project = create(owner)

    assert share(owner, project) == share(owner, project)


def test_a_link_stops_working_and_does_not_come_back(owner: TestClient) -> None:
    project = create(owner)
    token = share(owner, project)

    assert owner.delete(f"/api/projects/{project['id']}/share").status_code == 204

    assert owner.get(f"/api/shared/{token}").status_code == 404
    assert share(owner, project) != token
    assert owner.get(f"/api/shared/{token}").status_code == 404


def test_sharing_does_not_count_as_an_edit(owner: TestClient) -> None:
    project = create(owner)

    share(owner, project)

    [listed] = owner.get("/api/projects").json()
    assert listed["updatedAt"] == project["updatedAt"]
