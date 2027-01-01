from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, Response
from fastapi.routing import APIRoute
from starlette.middleware.base import RequestResponseEndpoint

from app.auth.limiter import AuthLimiters
from app.auth.router import router as auth_router
from app.core.config import Settings
from app.core.db import create_engine
from app.core.errors import DomainError
from app.core.logs import RequestLog
from app.error_handler import handle_domain_error
from app.health.router import router as health_router
from app.projects.router import router as projects_router
from app.projects.router import shared_router
from app.rooms.lobby import Lobby
from app.rooms.router import messages_router
from app.rooms.router import router as rooms_router
from app.sounds.router import links_router as sound_links_router
from app.sounds.router import router as sounds_router


def operation_id(route: APIRoute) -> str:
    """Use the function name, so generated client types stay readable."""
    return route.name


async def forbid_caching(request: Request, call_next: RequestResponseEndpoint) -> Response:
    """Vercel stands in front of the API, and could give the answer of one user to another.

    A route can say something else, but none lets Vercel keep its answer.
    """
    response = await call_next(request)
    response.headers.setdefault("Cache-Control", "no-store")
    return response


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        app.state.engine = create_engine(settings)
        app.state.lobby = Lobby(app.state.engine)
        yield
        await app.state.lobby.shut_down()
        await app.state.engine.dispose()

    app = FastAPI(
        title="Beatroom API",
        version="0.0.0",
        lifespan=lifespan,
        generate_unique_id_function=operation_id,
    )
    app.state.settings = settings
    app.state.auth_limiters = AuthLimiters()
    app.middleware("http")(forbid_caching)
    # The last one is the first to see a request.
    app.add_middleware(RequestLog)
    app.add_exception_handler(DomainError, handle_domain_error)
    app.include_router(health_router, prefix="/api")
    app.include_router(auth_router, prefix="/api")
    app.include_router(projects_router, prefix="/api")
    app.include_router(shared_router, prefix="/api")
    app.include_router(rooms_router, prefix="/api")
    app.include_router(sounds_router, prefix="/api")
    app.include_router(sound_links_router, prefix="/api")
    app.webhooks.include_router(messages_router)
    return app


app = create_app()
