import pytest
from alembic import command
from alembic.config import Config


@pytest.mark.usefixtures("database")
def test_migrations_match_the_models(alembic_config: Config) -> None:
    command.check(alembic_config)


@pytest.mark.usefixtures("database")
def test_migrations_can_be_undone(alembic_config: Config) -> None:
    command.downgrade(alembic_config, "base")
    command.upgrade(alembic_config, "head")
