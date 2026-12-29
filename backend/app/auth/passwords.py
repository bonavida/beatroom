import asyncio

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError

# The minimum that OWASP recommends for Argon2id.
MEMORY_KIB = 19 * 1024
PASSES = 2

# Each hash takes 19 MiB, and the server has 256. The rest wait for their turn.
MAX_CONCURRENT_HASHES = 4

_hasher = PasswordHasher(time_cost=PASSES, memory_cost=MEMORY_KIB, parallelism=1)
_slots = asyncio.Semaphore(MAX_CONCURRENT_HASHES)
_unknown_user_hash = _hasher.hash("")


def _matches(password_hash: str, password: str) -> bool:
    try:
        return _hasher.verify(password_hash, password)
    except VerifyMismatchError:
        return False


async def hash_password(password: str) -> str:
    async with _slots:
        return await asyncio.to_thread(_hasher.hash, password)


async def verify_password(password: str, password_hash: str | None) -> bool:
    """Without a hash it does the same work, so the time does not tell which usernames exist."""
    async with _slots:
        matches = await asyncio.to_thread(_matches, password_hash or _unknown_user_hash, password)
    return matches and password_hash is not None
