from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy.engine import URL, make_url
from sqlalchemy.ext.asyncio import AsyncEngine, create_async_engine

from app.core.config import Settings

CONNECT_TIMEOUT_SECONDS = 3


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
    return create_async_engine(url, pool_pre_ping=True, connect_args=connect_args)


def get_engine(request: Request) -> AsyncEngine:
    engine: AsyncEngine = request.app.state.engine
    return engine


EngineDep = Annotated[AsyncEngine, Depends(get_engine)]
