import pytest
from fastapi.testclient import TestClient

from app.auth.limiter import MAX_ATTEMPTS
from tests.database import execute

CREDENTIALS = {"username": "Ana_1", "password": "correct horse"}
WRONG_PASSWORD = {**CREDENTIALS, "password": "wrong horse"}


def sign_up(client: TestClient) -> None:
    assert client.post("/api/users", json=CREDENTIALS).status_code == 201


def test_signing_up_starts_a_session(client: TestClient) -> None:
    response = client.post("/api/users", json=CREDENTIALS)

    assert response.status_code == 201
    assert response.json() == {"username": "Ana_1"}
    assert client.get("/api/users/me").json() == {"username": "Ana_1"}


def test_the_session_cookie_is_out_of_reach_of_scripts_and_other_sites(client: TestClient) -> None:
    response = client.post("/api/users", json=CREDENTIALS)

    attributes = response.headers["Set-Cookie"].split("; ")[1:]
    assert set(attributes) == {
        "HttpOnly",
        "Secure",
        "SameSite=lax",
        "Path=/",
        "Max-Age=2592000",
    }


def test_a_username_is_unique_ignoring_case(client: TestClient) -> None:
    sign_up(client)

    response = client.post("/api/users", json={**CREDENTIALS, "username": "ANA_1"})

    assert response.status_code == 409
    assert response.json() == {"detail": "This username is taken"}


@pytest.mark.parametrize(
    "changes",
    [
        {"username": "an"},
        {"username": "a" * 21},
        {"username": "ana maria"},
        {"username": "ana\n"},
        {"password": "a" * 7},
        {"password": "a" * 129},
    ],
)
def test_rejects_credentials_that_break_the_rules(
    client: TestClient, changes: dict[str, str]
) -> None:
    assert client.post("/api/users", json={**CREDENTIALS, **changes}).status_code == 422


def test_signs_in_ignoring_the_case_of_the_username(client: TestClient) -> None:
    sign_up(client)
    client.cookies.clear()

    response = client.post("/api/session", json={**CREDENTIALS, "username": "ana_1"})

    assert response.status_code == 200
    assert response.json() == {"username": "Ana_1"}
    assert client.get("/api/users/me").json() is not None


def test_a_wrong_password_and_an_unknown_username_look_the_same(client: TestClient) -> None:
    sign_up(client)
    client.cookies.clear()

    wrong_password = client.post("/api/session", json=WRONG_PASSWORD)
    unknown_username = client.post("/api/session", json={**CREDENTIALS, "username": "leo"})

    assert wrong_password.status_code == unknown_username.status_code == 401
    assert wrong_password.json() == unknown_username.json()
    assert "Set-Cookie" not in wrong_password.headers


def test_stops_password_guessing(client: TestClient) -> None:
    sign_up(client)
    for _ in range(MAX_ATTEMPTS):
        assert client.post("/api/session", json=WRONG_PASSWORD).status_code == 401

    response = client.post("/api/session", json=CREDENTIALS)

    assert response.status_code == 429
    assert int(response.headers["Retry-After"]) > 0


def test_signing_out_ends_the_session_on_the_server(client: TestClient) -> None:
    sign_up(client)
    token = client.cookies["session"]

    assert client.delete("/api/session").status_code == 204

    assert "session" not in client.cookies
    client.cookies.set("session", token)
    assert client.get("/api/users/me").json() is None


def test_signing_out_without_a_session_is_not_an_error(client: TestClient) -> None:
    assert client.delete("/api/session").status_code == 204


def test_signing_out_keeps_the_sessions_of_other_devices(client: TestClient) -> None:
    sign_up(client)
    other_device = client.cookies["session"]
    client.cookies.clear()
    client.post("/api/session", json=CREDENTIALS)

    client.delete("/api/session")

    client.cookies.set("session", other_device)
    assert client.get("/api/users/me").json() == {"username": "Ana_1"}


@pytest.mark.parametrize("token", [None, "made-up"])
def test_asks_to_sign_in_without_a_valid_session(client: TestClient, token: str | None) -> None:
    if token:
        client.cookies.set("session", token)

    response = client.get("/api/projects")

    assert response.status_code == 401
    assert response.json() == {"detail": "Sign in to continue"}
    assert client.get("/api/users/me").json() is None


def test_a_session_expires(client: TestClient) -> None:
    sign_up(client)

    execute("UPDATE sessions SET expires_at = now()")

    assert client.get("/api/users/me").json() is None
