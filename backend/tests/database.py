import asyncio

from sqlalchemy import text

from app.core.config import Settings
from app.core.db import create_engine


def execute(statement: str) -> None:
    """Run SQL in the database of the current settings, outside the app."""

    async def run() -> None:
        engine = create_engine(Settings()).execution_options(isolation_level="AUTOCOMMIT")
        async with engine.connect() as connection:
            await connection.execute(text(statement))
        await engine.dispose()

    asyncio.run(run())
