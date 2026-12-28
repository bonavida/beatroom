from fastapi.testclient import TestClient
from pydantic import PostgresDsn

from app.core.config import Settings
from app.main import create_app


def test_reports_ok_when_the_database_is_reachable() -> None:
    with TestClient(create_app()) as client:
        response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "up"}


def test_reports_degraded_when_the_database_is_unreachable() -> None:
    # Port 1 is reserved, so the connection is refused immediately.
    settings = Settings(
        database_url=PostgresDsn("postgresql+asyncpg://beatroom:beatroom@localhost:1/beatroom")
    )

    with TestClient(create_app(settings)) as client:
        response = client.get("/api/health")

    assert response.status_code == 503
    assert response.json() == {"status": "degraded", "database": "down"}
