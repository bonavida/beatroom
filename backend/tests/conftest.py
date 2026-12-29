from collections.abc import Iterator

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app
from tests.database import execute

# Apart from the database of `make dev`, so running the tests does not delete what is in it.
TEST_DATABASE = "beatroom_test"


@pytest.fixture(scope="session")
def alembic_config() -> Config:
    return Config(toml_file="pyproject.toml")


@pytest.fixture(scope="session")
def database(alembic_config: Config) -> Iterator[None]:
    """Create the test database from scratch, with the migrations."""
    execute(f"DROP DATABASE IF EXISTS {TEST_DATABASE} WITH (FORCE)")
    execute(f"CREATE DATABASE {TEST_DATABASE}")
    url = str(Settings().database_url).rsplit("/", 1)[0]
    with pytest.MonkeyPatch.context() as patch:
        patch.setenv("BEATROOM_DATABASE_URL", f"{url}/{TEST_DATABASE}")
        command.upgrade(alembic_config, "head")
        yield


@pytest.fixture
def client(database: None) -> Iterator[TestClient]:
    execute("TRUNCATE users CASCADE")
    # The session cookie is only sent over HTTPS.
    with TestClient(create_app(), base_url="https://testserver") as client:
        yield client
