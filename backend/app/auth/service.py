import hashlib
import secrets
from datetime import UTC, datetime, timedelta

from sqlalchemy import delete, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.errors import InvalidCredentials, NotSignedIn, UsernameTaken
from app.auth.limiter import AuthLimiters
from app.auth.models import User, UserSession
from app.auth.passwords import hash_password, verify_password

SESSION_LIFETIME = timedelta(days=30)
TOKEN_BYTES = 32


def _hash_token(token: str) -> bytes:
    """A fast hash is enough here: unlike a password, a random token cannot be guessed."""
    return hashlib.sha256(token.encode()).digest()


async def _start_session(db: AsyncSession, user: User) -> str:
    """Return the token, which is not kept anywhere on the server."""
    now = datetime.now(UTC)
    token = secrets.token_urlsafe(TOKEN_BYTES)
    await db.execute(delete(UserSession).where(UserSession.expires_at <= now))
    db.add(
        UserSession(
            token_hash=_hash_token(token), user_id=user.id, expires_at=now + SESSION_LIFETIME
        )
    )
    await db.commit()
    return token


async def sign_up(
    db: AsyncSession, limiters: AuthLimiters, address: str | None, username: str, password: str
) -> tuple[User, str]:
    limiters.register_sign_up(address)
    user = User(username=username, password_hash=await hash_password(password))
    db.add(user)
    try:
        await db.flush()
    # The index decides, because two people can ask for the same username at once.
    except IntegrityError as error:
        raise UsernameTaken from error
    return user, await _start_session(db, user)


async def sign_in(
    db: AsyncSession, limiters: AuthLimiters, address: str | None, username: str, password: str
) -> tuple[User, str]:
    limiters.register_sign_in(username, address)
    user = await db.scalar(select(User).where(func.lower(User.username) == username.lower()))
    is_valid = await verify_password(password, user.password_hash if user else None)
    if user is None or not is_valid:
        raise InvalidCredentials
    limiters.forget_username(username)
    return user, await _start_session(db, user)


async def sign_out(db: AsyncSession, token: str) -> None:
    await db.execute(delete(UserSession).where(UserSession.token_hash == _hash_token(token)))
    await db.commit()


async def get_user(db: AsyncSession, token: str) -> User:
    user = await db.scalar(
        select(User)
        .join(UserSession)
        .where(
            UserSession.token_hash == _hash_token(token),
            UserSession.expires_at > datetime.now(UTC),
        )
    )
    if user is None:
        raise NotSignedIn
    return user
