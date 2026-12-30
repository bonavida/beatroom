import pytest

from app.rooms.throttle import MESSAGES_PER_SECOND, Throttle
from tests.clock import Clock


def test_only_what_goes_over_a_second_of_messages_waits() -> None:
    throttle = Throttle(Clock())

    delays = [throttle.get_delay() for _ in range(MESSAGES_PER_SECOND + 2)]

    assert delays[:MESSAGES_PER_SECOND] == pytest.approx([0] * MESSAGES_PER_SECOND)
    assert delays[MESSAGES_PER_SECOND:] == pytest.approx(
        [1 / MESSAGES_PER_SECOND, 2 / MESSAGES_PER_SECOND]
    )


def test_a_pause_makes_room_for_more() -> None:
    clock = Clock()
    throttle = Throttle(clock)
    for _ in range(MESSAGES_PER_SECOND * 3):
        throttle.get_delay()

    clock.now += 60

    assert throttle.get_delay() == 0
