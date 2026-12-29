import math
import time
from collections.abc import Callable

from app.auth.errors import TooManyAttempts

MAX_ATTEMPTS = 10
WINDOW_SECONDS = 15 * 60


class SignInLimiter:
    """Slows down password guessing, by username.

    It lives in memory because the API is a single process, so a restart forgets the attempts.
    """

    def __init__(self, now: Callable[[], float] = time.monotonic) -> None:
        self._now = now
        self._attempts: dict[str, list[float]] = {}

    def register(self, username: str) -> None:
        """Count an attempt before checking the password, so parallel ones cannot get past."""
        now = self._now()
        self._forget_before(now - WINDOW_SECONDS)
        attempts = self._attempts.setdefault(username.lower(), [])
        if len(attempts) >= MAX_ATTEMPTS:
            raise TooManyAttempts(math.ceil(attempts[0] + WINDOW_SECONDS - now))
        attempts.append(now)

    def reset(self, username: str) -> None:
        self._attempts.pop(username.lower(), None)

    def _forget_before(self, limit: float) -> None:
        recent = {
            username: [attempt for attempt in attempts if attempt > limit]
            for username, attempts in self._attempts.items()
        }
        self._attempts = {username: attempts for username, attempts in recent.items() if attempts}
