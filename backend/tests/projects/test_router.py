from typing import Any
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from app.projects.service import MAX_PROJECTS
from tests.database import execute
from tests.projects.pattern_cases import PATTERN, change_pattern
from tests.requests import create_project, sign_up

# Every route that reaches one project by its id.
PROJECT_ROUTES = [
    ("GET", "/api/projects/{id}"),
    ("PATCH", "/api/projects/{id}"),
    ("DELETE", "/api/projects/{id}"),
    ("PUT", "/api/projects/{id}/share"),
    ("DELETE", "/api/projects/{id}/share"),
    ("PUT", "/api/projects/{id}/invite"),
    ("DELETE", "/api/projects/{id}/invite"),
    ("POST", "/api/projects/{id}/ticket"),
    ("PUT", "/api/projects/{id}/sounds/kick"),
    ("DELETE", "/api/projects/{id}/sounds/kick"),
]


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
    project = create_project(owner)

    response = owner.get(f"/api/projects/{project['id']}")

    assert response.json() == project
    assert project["name"] == "Night bus"
    assert project["pattern"] == PATTERN
    assert project["shareToken"] is None
    assert project["sounds"] == {}


def test_lists_the_last_edited_first(owner: TestClient) -> None:
    create_project(owner, "First")
    second = create_project(owner, "Second")
    create_project(owner, "Third")

    owner.patch(f"/api/projects/{second['id']}", json={"name": "Second again"})

    names = [project["name"] for project in owner.get("/api/projects").json()]
    assert names == ["Second again", "Third", "First"]


def test_renames_a_project(owner: TestClient) -> None:
    url = f"/api/projects/{create_project(owner)['id']}"

    renamed = owner.patch(url, json={"name": "  Day bus "}).json()

    assert (renamed["name"], renamed["pattern"]) == ("Day bus", PATTERN)
    assert owner.get(url).json() == renamed


def test_deletes_a_project(owner: TestClient) -> None:
    project = create_project(owner)

    assert owner.delete(f"/api/projects/{project['id']}").status_code == 204

    assert owner.get(f"/api/projects/{project['id']}").status_code == 404
    assert owner.get("/api/projects").json() == []


@pytest.mark.parametrize("name", ["", "   ", "a" * 61, "null \x00 byte"])
def test_rejects_a_name(owner: TestClient, name: str) -> None:
    response = owner.post("/api/projects", json={"name": name, "pattern": PATTERN})

    assert response.status_code == 422


def test_rejects_a_damaged_pattern(owner: TestClient) -> None:
    damaged = {"name": "Night bus", "pattern": change_pattern("tempo", 1000)}

    assert owner.post("/api/projects", json=damaged).status_code == 422


def test_does_not_accept_a_pattern_outside_its_room(owner: TestClient) -> None:
    project = create_project(owner)
    url = f"/api/projects/{project['id']}"
    body = {"name": "Day bus", "pattern": change_pattern("tempo", 140)}

    assert owner.patch(url, json=body).status_code == 422
    assert owner.get(url).json() == project


def test_limits_the_projects_of_an_account(owner: TestClient) -> None:
    project = create_project(owner)
    execute(
        "INSERT INTO projects (id, owner_id, name, pattern)"
        " SELECT gen_random_uuid(), owner_id, name, pattern FROM projects,"
        f" generate_series(2, {MAX_PROJECTS})"
    )

    response = owner.post("/api/projects", json={"name": "One more", "pattern": PATTERN})
    assert response.status_code == 409

    owner.delete(f"/api/projects/{project['id']}")
    create_project(owner)


@pytest.mark.parametrize(("method", "path"), PROJECT_ROUTES)
def test_nobody_else_can_reach_a_project(owner: TestClient, method: str, path: str) -> None:
    project = create_project(owner)
    share(owner, project)
    # Renaming accepts nothing else, and the other routes take only what they need.
    body = {"name": "Mine now"} if method == "PATCH" else {"soundId": str(uuid4())}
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
    project = create_project(owner)
    token = share(owner, project)
    owner.patch(f"/api/projects/{project['id']}", json={"name": "Day bus"})
    owner.cookies.clear()

    response = owner.get(f"/api/shared/{token}")

    # Nothing else, such as the id or the owner.
    assert response.json() == {"name": "Day bus", "pattern": PATTERN, "sounds": {}}


def test_sharing_twice_keeps_the_link(owner: TestClient) -> None:
    project = create_project(owner)

    assert share(owner, project) == share(owner, project)


def test_a_link_stops_working_and_does_not_come_back(owner: TestClient) -> None:
    project = create_project(owner)
    token = share(owner, project)

    assert owner.delete(f"/api/projects/{project['id']}/share").status_code == 204

    assert owner.get(f"/api/shared/{token}").status_code == 404
    assert share(owner, project) != token
    assert owner.get(f"/api/shared/{token}").status_code == 404


def test_sharing_does_not_count_as_an_edit(owner: TestClient) -> None:
    project = create_project(owner)

    share(owner, project)

    [listed] = owner.get("/api/projects").json()
    assert listed["updatedAt"] == project["updatedAt"]
