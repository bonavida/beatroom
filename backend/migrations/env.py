import asyncio

from alembic import context
from sqlalchemy import Connection

# Importing the models adds their tables to the metadata.
import app.auth.models
import app.projects.models
import app.sounds.models  # noqa: F401
from app.core.config import Settings
from app.core.db import Base, create_engine


def run_migrations(connection: Connection) -> None:
    context.configure(connection=connection, target_metadata=Base.metadata)
    with context.begin_transaction():
        context.run_migrations()


async def main() -> None:
    engine = create_engine(Settings())
    async with engine.connect() as connection:
        await connection.run_sync(run_migrations)
    await engine.dispose()


asyncio.run(main())
