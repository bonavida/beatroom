import asyncio
import time
from collections.abc import Callable

MESSAGES_PER_SECOND = 40


class Throttle:
    """Makes someone who sends too much wait, instead of disconnecting them.

    A page that comes back after a while has many changes to send at once. Up to one second of
    messages goes through without waiting.
    """

    def __init__(self, now: Callable[[], float] = time.monotonic) -> None:
        self._now = now
        self._used_until = 0.0

    def get_delay(self) -> float:
        """Count a message, and return the seconds to wait before attending to it."""
        now = self._now()
        self._used_until = max(self._used_until, now) + 1 / MESSAGES_PER_SECOND
        return max(self._used_until - now - 1, 0)

    async def wait(self) -> None:
        if delay := self.get_delay():
            await asyncio.sleep(delay)
