import json
import logging

import pytest
from fastapi.testclient import TestClient

from app.core.logs import JsonFormatter
from app.main import create_app
from tests.database import execute
from tests.requests import create_project, sign_up


def get_lines(caplog: pytest.LogCaptureFixture) -> list[dict[str, object]]:
    return [json.loads(JsonFormatter().format(record)) for record in caplog.records]


def test_logs_each_request_without_links_or_usernames(
    client: TestClient, caplog: pytest.LogCaptureFixture
) -> None:
    caplog.set_level(logging.INFO, logger="app")
    sign_up(client, "ana-secret")
    project = create_project(client)
    token = client.put(f"/api/projects/{project['id']}/share").json()["shareToken"]
    client.get(f"/api/shared/{token}?from=ana-secret")
    client.get(f"/api/missing/{token}")

    lines = get_lines(caplog)
    assert [(line["method"], line["route"], line["status"]) for line in lines] == [
        ("POST", "/users", 201),
        ("POST", "/projects", 201),
        ("PUT", "/projects/{project_id}/share", 200),
        ("GET", "/shared/{share_token}", 200),
        ("GET", None, 404),
    ]
    assert set(lines[0]) == {
        "time",
        "level",
        "message",
        "method",
        "route",
        "status",
        "durationMs",
    }
    assert token not in json.dumps(lines)
    assert "ana-secret" not in json.dumps(lines)


def test_logs_a_request_that_breaks(database: None, caplog: pytest.LogCaptureFixture) -> None:
    caplog.set_level(logging.INFO, logger="app")
    execute("TRUNCATE users CASCADE")
    with TestClient(
        create_app(), base_url="https://testserver", raise_server_exceptions=False
    ) as client:
        sign_up(client, "ana")
        execute("ALTER TABLE projects RENAME TO lost")
        try:
            assert client.get("/api/projects").status_code == 500
        finally:
            execute("ALTER TABLE lost RENAME TO projects")

    last_line = get_lines(caplog)[-1]
    assert (last_line["route"], last_line["status"]) == ("/projects", 500)


def test_an_error_says_where_it_was_but_not_its_message() -> None:
    logger = logging.Logger("test")
    try:
        raise ValueError("Key (username)=(ana) already exists")
    except ValueError as error:
        record = logger.makeRecord(
            "test",
            logging.ERROR,
            __file__,
            1,
            "It broke",
            (),
            (ValueError, error, error.__traceback__),
        )

    line = json.loads(JsonFormatter().format(record))

    assert (line["level"], line["message"], line["error"]) == ("error", "It broke", "ValueError")
    assert "test_logs.py" in line["trace"][0]
    assert "ana" not in json.dumps(line)
