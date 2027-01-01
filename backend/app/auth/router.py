from fastapi import APIRouter, Response, status

from app.auth import service
from app.auth.dependencies import (
    SESSION_COOKIE,
    AuthLimitersDep,
    OptionalUserDep,
    SessionTokenDep,
)
from app.auth.models import User
from app.auth.schemas import Credentials, SignedInUser
from app.core.address import AddressDep
from app.core.db import DbDep
from app.core.errors import ErrorResponse

router = APIRouter(tags=["auth"])


def _set_session_cookie(response: Response, token: str) -> None:
    """`Lax` keeps the cookie out of requests that other sites send to the API."""
    response.set_cookie(
        SESSION_COOKIE,
        token,
        max_age=int(service.SESSION_LIFETIME.total_seconds()),
        httponly=True,
        secure=True,
        samesite="lax",
    )


@router.post(
    "/users",
    status_code=status.HTTP_201_CREATED,
    response_model=SignedInUser,
    responses={
        status.HTTP_409_CONFLICT: {"model": ErrorResponse},
        status.HTTP_429_TOO_MANY_REQUESTS: {"model": ErrorResponse},
    },
)
async def sign_up(
    credentials: Credentials,
    db: DbDep,
    limiters: AuthLimitersDep,
    address: AddressDep,
    response: Response,
) -> User:
    user, token = await service.sign_up(
        db, limiters, address, credentials.username, credentials.password.get_secret_value()
    )
    _set_session_cookie(response, token)
    return user


@router.get("/users/me", response_model=SignedInUser | None)
async def get_me(user: OptionalUserDep) -> User | None:
    """Nobody being signed in is an answer, not an error: the home page asks on every visit."""
    return user


@router.post(
    "/session",
    response_model=SignedInUser,
    responses={
        status.HTTP_401_UNAUTHORIZED: {"model": ErrorResponse},
        status.HTTP_429_TOO_MANY_REQUESTS: {"model": ErrorResponse},
    },
)
async def sign_in(
    credentials: Credentials,
    db: DbDep,
    limiters: AuthLimitersDep,
    address: AddressDep,
    response: Response,
) -> User:
    user, token = await service.sign_in(
        db, limiters, address, credentials.username, credentials.password.get_secret_value()
    )
    _set_session_cookie(response, token)
    return user


@router.delete("/session", status_code=status.HTTP_204_NO_CONTENT)
async def sign_out(db: DbDep, token: SessionTokenDep, response: Response) -> None:
    """Works without a session too, so signing out twice is not an error."""
    if token is not None:
        await service.sign_out(db, token)
    response.delete_cookie(SESSION_COOKIE, httponly=True, secure=True, samesite="lax")
