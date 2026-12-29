import pytest

from app.auth.errors import TooManyAttempts
from app.auth.limiter import MAX_ATTEMPTS, WINDOW_SECONDS, SignInLimiter


class Clock:
    def __init__(self) -> None:
        self.now = 1000.0

    def __call__(self) -> float:
        return self.now


def use_every_attempt(limiter: SignInLimiter, username: str) -> None:
    for _ in range(MAX_ATTEMPTS):
        limiter.register(username)


def test_blocks_a_username_after_too_many_attempts() -> None:
    limiter = SignInLimiter(Clock())
    use_every_attempt(limiter, "ana")

    with pytest.raises(TooManyAttempts) as error:
        limiter.register("ANA")

    assert error.value.retry_after_seconds == WINDOW_SECONDS
    limiter.register("leo")


def test_allows_an_attempt_when_the_oldest_one_expires() -> None:
    clock = Clock()
    limiter = SignInLimiter(clock)
    limiter.register("ana")
    clock.now += 60
    for _ in range(MAX_ATTEMPTS - 1):
        limiter.register("ana")

    clock.now += WINDOW_SECONDS - 60
    limiter.register("ana")

    with pytest.raises(TooManyAttempts) as error:
        limiter.register("ana")
    assert error.value.retry_after_seconds == 60


def test_starts_again_after_a_reset() -> None:
    limiter = SignInLimiter(Clock())
    use_every_attempt(limiter, "ana")

    limiter.reset("Ana")

    use_every_attempt(limiter, "ana")
