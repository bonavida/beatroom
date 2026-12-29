from fastapi import Request, status
from fastapi.responses import JSONResponse

from app.auth.errors import InvalidCredentials, NotSignedIn, TooManyAttempts, UsernameTaken
from app.core.errors import DomainError, ErrorResponse
from app.projects.errors import ProjectNotFound, TooManyProjects

STATUS_BY_ERROR: dict[type[DomainError], int] = {
    InvalidCredentials: status.HTTP_401_UNAUTHORIZED,
    NotSignedIn: status.HTTP_401_UNAUTHORIZED,
    ProjectNotFound: status.HTTP_404_NOT_FOUND,
    TooManyAttempts: status.HTTP_429_TOO_MANY_REQUESTS,
    TooManyProjects: status.HTTP_409_CONFLICT,
    UsernameTaken: status.HTTP_409_CONFLICT,
}


async def handle_domain_error(_request: Request, error: Exception) -> JSONResponse:
    """The only place that knows which status each domain error has."""
    # Starlette types every handler with `Exception`, but only registers this one for DomainError.
    assert isinstance(error, DomainError)  # noqa: S101
    headers = (
        {"Retry-After": str(error.retry_after_seconds)}
        if isinstance(error, TooManyAttempts)
        else None
    )
    return JSONResponse(
        ErrorResponse(detail=str(error)).model_dump(),
        status_code=STATUS_BY_ERROR[type(error)],
        headers=headers,
    )
