import pytest
from fastapi.testclient import TestClient

from app.main import create_app


@pytest.mark.parametrize("path", ["/api/health", "/api/missing"])
def test_forbids_caching_every_response(path: str) -> None:
    with TestClient(create_app()) as client:
        response = client.get(path)

    assert response.headers["Cache-Control"] == "no-store"
