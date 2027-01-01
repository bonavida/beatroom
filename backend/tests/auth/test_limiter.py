import pytest

from app.auth.errors import TooManyAttempts
from app.auth.limiter import (
    MAX_SIGN_INS_BY_ADDRESS,
    MAX_SIGN_INS_BY_USERNAME,
    AuthLimiters,
    Limiter,
)
from tests.clock import Clock

MAX_ATTEMPTS = 3
WINDOW_SECONDS = 900


def create_limiter(clock: Clock | None = None) -> Limiter:
    return Limiter(MAX_ATTEMPTS, WINDOW_SECONDS, clock or Clock())


def test_blocks_a_key_after_too_many_attempts() -> None:
    limiter = create_limiter()
    for _ in range(MAX_ATTEMPTS):
        limiter.register("ana")

    with pytest.raises(TooManyAttempts) as error:
        limiter.register("ana")

    assert error.value.retry_after_seconds == WINDOW_SECONDS
    limiter.register("leo")


def test_allows_an_attempt_when_the_oldest_one_expires() -> None:
    clock = Clock()
    limiter = create_limiter(clock)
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
    limiter = create_limiter()
    for _ in range(MAX_ATTEMPTS):
        limiter.register("ana")

    limiter.reset("ana")

    limiter.register("ana")


def test_the_right_password_forgets_the_username_in_any_case() -> None:
    limiters = AuthLimiters()
    for _ in range(MAX_SIGN_INS_BY_USERNAME):
        limiters.register_sign_in("ana", None)
    with pytest.raises(TooManyAttempts):
        limiters.register_sign_in("ANA", None)

    limiters.forget_username("Ana")

    limiters.register_sign_in("ana", None)


def test_the_right_password_does_not_forget_the_address() -> None:
    limiters = AuthLimiters()
    for _ in range(MAX_SIGN_INS_BY_ADDRESS):
        limiters.register_sign_in("ana", "1.1.1.1")
        limiters.forget_username("ana")

    with pytest.raises(TooManyAttempts):
        limiters.register_sign_in("ana", "1.1.1.1")


def test_an_address_over_its_limit_does_not_lock_usernames() -> None:
    limiters = AuthLimiters()
    for attempt in range(MAX_SIGN_INS_BY_ADDRESS):
        limiters.register_sign_in(f"user-{attempt}", "1.1.1.1")
    for _ in range(MAX_SIGN_INS_BY_USERNAME):
        with pytest.raises(TooManyAttempts):
            limiters.register_sign_in("ana", "1.1.1.1")

    limiters.register_sign_in("ana", "2.2.2.2")
