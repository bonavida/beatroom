import math
import time
from collections.abc import Callable

from app.auth.errors import TooManyAttempts

MINUTE = 60
HOUR = 60 * MINUTE

MAX_SIGN_INS_BY_USERNAME = 10
MAX_SIGN_INS_BY_ADDRESS = 30
MAX_SIGN_UPS_BY_ADDRESS = 20
SIGN_IN_WINDOW = 15 * MINUTE
SIGN_UP_WINDOW = HOUR


class Limiter:
    """Allows a number of attempts for each key, such as a username, in any stretch of time.

    It lives in memory because the API is a single process, so a restart forgets the attempts.
    """

    def __init__(
        self, max_attempts: int, window_seconds: int, now: Callable[[], float] = time.monotonic
    ) -> None:
        self._max_attempts = max_attempts
        self._window_seconds = window_seconds
        self._now = now
        self._attempts: dict[str, list[float]] = {}

    def register(self, key: str) -> None:
        """Count an attempt before doing what it asks for, so parallel ones cannot get past."""
        now = self._now()
        self._forget_before(now - self._window_seconds)
        attempts = self._attempts.setdefault(key, [])
        if len(attempts) >= self._max_attempts:
            raise TooManyAttempts(math.ceil(attempts[0] + self._window_seconds - now))
        attempts.append(now)

    def reset(self, key: str) -> None:
        self._attempts.pop(key, None)

    def _forget_before(self, limit: float) -> None:
        recent = {
            key: [attempt for attempt in attempts if attempt > limit]
            for key, attempts in self._attempts.items()
        }
        self._attempts = {key: attempts for key, attempts in recent.items() if attempts}


class AuthLimiters:
    """Slows down guessing a password, trying one with many usernames, and making accounts.

    Without an address, which is how development works, only the limit by username counts.
    """

    def __init__(self) -> None:
        self._sign_ins_by_username = Limiter(MAX_SIGN_INS_BY_USERNAME, SIGN_IN_WINDOW)
        self._sign_ins_by_address = Limiter(MAX_SIGN_INS_BY_ADDRESS, SIGN_IN_WINDOW)
        self._sign_ups_by_address = Limiter(MAX_SIGN_UPS_BY_ADDRESS, SIGN_UP_WINDOW)

    def register_sign_up(self, address: str | None) -> None:
        if address is not None:
            self._sign_ups_by_address.register(address)

    def register_sign_in(self, username: str, address: str | None) -> None:
        # The address goes first, so whoever is over its limit cannot lock more usernames.
        if address is not None:
            self._sign_ins_by_address.register(address)
        self._sign_ins_by_username.register(username.lower())

    def forget_username(self, username: str) -> None:
        """After the right password. The address stays, or any account would reset it."""
        self._sign_ins_by_username.reset(username.lower())
