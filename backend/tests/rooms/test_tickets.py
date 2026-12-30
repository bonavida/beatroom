from uuid import uuid4

from app.rooms.tickets import TICKET_LIFETIME_SECONDS, Seat, TicketOffice
from tests.clock import Clock

GUEST = Seat(uuid4(), is_owner=False, username=None)
OWNER = Seat(GUEST.project_id, is_owner=True, username="ana")


def test_a_ticket_works_once() -> None:
    office = TicketOffice()
    ticket = office.issue(GUEST)

    assert office.redeem(ticket) == GUEST
    assert office.redeem(ticket) is None


def test_a_made_up_ticket_does_not_work() -> None:
    assert TicketOffice().redeem("made-up") is None


def test_a_ticket_expires() -> None:
    clock = Clock()
    office = TicketOffice(clock)
    in_time, late = office.issue(GUEST), office.issue(GUEST)

    clock.now += TICKET_LIFETIME_SECONDS - 1
    assert office.redeem(in_time) == GUEST

    clock.now += 1
    assert office.redeem(late) is None


def test_cancels_only_the_guests_of_that_project() -> None:
    office = TicketOffice()
    other_guest = Seat(uuid4(), is_owner=False, username=None)
    tickets = [office.issue(seat) for seat in (GUEST, OWNER, other_guest)]

    office.cancel_guests(GUEST.project_id)

    assert [office.redeem(ticket) for ticket in tickets] == [None, OWNER, other_guest]
