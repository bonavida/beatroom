from typing import Annotated

from fastapi import Depends, Request
from fastapi.security import APIKeyCookie

from app.auth import service
from app.auth.errors import NotSignedIn
from app.auth.limiter import SignInLimiter
from app.auth.models import User
from app.core.db import DbDep

SESSION_COOKIE = "session"

SessionTokenDep = Annotated[
    str | None, Depends(APIKeyCookie(name=SESSION_COOKIE, auto_error=False))
]


def get_sign_in_limiter(request: Request) -> SignInLimiter:
    limiter: SignInLimiter = request.app.state.sign_in_limiter
    return limiter


SignInLimiterDep = Annotated[SignInLimiter, Depends(get_sign_in_limiter)]


async def get_current_user(db: DbDep, token: SessionTokenDep) -> User:
    if token is None:
        raise NotSignedIn
    return await service.get_user(db, token)


CurrentUserDep = Annotated[User, Depends(get_current_user)]


async def get_optional_user(db: DbDep, token: SessionTokenDep) -> User | None:
    try:
        return await get_current_user(db, token)
    except NotSignedIn:
        return None


OptionalUserDep = Annotated[User | None, Depends(get_optional_user)]
