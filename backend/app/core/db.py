from collections.abc import AsyncIterator
from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy import MetaData
from sqlalchemy.engine import URL, make_url
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from app.core.config import Settings

CONNECT_TIMEOUT_SECONDS = 3

# Explicit names, so that a migration can refer to any constraint.
NAMING_CONVENTION = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}


class Base(DeclarativeBase):
    metadata = MetaData(naming_convention=NAMING_CONVENTION)


def get_connection(database_url: str) -> tuple[URL, dict[str, object]]:
    """Adapt a URL as hosts give it, with options for `psql` that asyncpg does not accept.

    Any `sslmode` turns on encryption and also checks the certificate, unlike `require` on its own.
    """
    url = make_url(database_url)
    uses_ssl = url.query.get("sslmode", "disable") != "disable"
    return (
        url.set(drivername="postgresql+asyncpg", query={}),
        {"timeout": CONNECT_TIMEOUT_SECONDS, "ssl": uses_ssl},
    )


def create_engine(settings: Settings) -> AsyncEngine:
    url, connect_args = get_connection(str(settings.database_url))
    return create_async_engine(
        url,
        pool_pre_ping=True,
        connect_args=connect_args,
        # Errors end up in the logs, where the values of a query should not be.
        hide_parameters=True,
    )


def get_engine(request: Request) -> AsyncEngine:
    engine: AsyncEngine = request.app.state.engine
    return engine


EngineDep = Annotated[AsyncEngine, Depends(get_engine)]


async def get_db(engine: EngineDep) -> AsyncIterator[AsyncSession]:
    async with AsyncSession(engine, expire_on_commit=False) as db:
        yield db


# Called `db` and not `session`, which is what a signed-in user has.
DbDep = Annotated[AsyncSession, Depends(get_db)]
