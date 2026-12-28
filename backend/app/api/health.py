import logging

from fastapi import APIRouter, Response, status
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.core.db import EngineDep
from app.schemas.health import Health

logger = logging.getLogger(__name__)

router = APIRouter(tags=["health"])


@router.get(
    "/health",
    responses={
        status.HTTP_503_SERVICE_UNAVAILABLE: {
            "model": Health,
            "description": "The API is running but the database is unreachable",
        }
    },
)
async def get_health(engine: EngineDep, response: Response) -> Health:
    try:
        async with engine.connect() as connection:
            await connection.execute(text("SELECT 1"))
    # asyncpg raises plain OSError (including TimeoutError) when it cannot connect.
    except (SQLAlchemyError, OSError):
        logger.warning("Database health check failed", exc_info=True)
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
        return Health(status="degraded", database="down")
    return Health(status="ok", database="up")
