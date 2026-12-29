from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, Response
from fastapi.routing import APIRoute
from starlette.middleware.base import RequestResponseEndpoint

from app.core.config import Settings
from app.core.db import create_engine
from app.health.router import router as health_router


def operation_id(route: APIRoute) -> str:
    """Use the function name, so generated client types stay readable."""
    return route.name


async def forbid_caching(request: Request, call_next: RequestResponseEndpoint) -> Response:
    """Vercel stands in front of the API, and could give the answer of one user to another."""
    response = await call_next(request)
    response.headers["Cache-Control"] = "no-store"
    return response


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        app.state.engine = create_engine(settings)
        yield
        await app.state.engine.dispose()

    app = FastAPI(
        title="Beatroom API",
        version="0.0.0",
        lifespan=lifespan,
        generate_unique_id_function=operation_id,
    )
    app.middleware("http")(forbid_caching)
    app.include_router(health_router, prefix="/api")
    return app


app = create_app()
