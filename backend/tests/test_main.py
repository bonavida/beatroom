import pytest
from fastapi.testclient import TestClient


@pytest.mark.parametrize("path", ["/api/health", "/api/missing"])
def test_forbids_caching_every_response(client: TestClient, path: str) -> None:
    response = client.get(path)

    assert response.headers["Cache-Control"] == "no-store"


def test_describes_the_api(client: TestClient) -> None:
    assert client.get("/openapi.json").status_code == 200
