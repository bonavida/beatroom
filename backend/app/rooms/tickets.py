import secrets
import time
from collections.abc import Callable
from dataclasses import dataclass
from uuid import UUID

TICKET_LIFETIME_SECONDS = 30
TICKET_BYTES = 32


@dataclass(frozen=True)
class Seat:
    """What a ticket gives access to."""

    project_id: UUID
    is_owner: bool
    # Nothing for a guest without an account.
    username: str | None


class TicketOffice:
    """Lets the browser into a room without its session cookie, which only the web address receives.

    It lives in memory, like the rooms.
    """

    def __init__(self, now: Callable[[], float] = time.monotonic) -> None:
        self._now = now
        self._tickets: dict[str, tuple[Seat, float]] = {}

    def issue(self, seat: Seat) -> str:
        now = self._now()
        self._tickets = {
            ticket: (other, expires_at)
            for ticket, (other, expires_at) in self._tickets.items()
            if expires_at > now
        }
        ticket = secrets.token_urlsafe(TICKET_BYTES)
        self._tickets[ticket] = (seat, now + TICKET_LIFETIME_SECONDS)
        return ticket

    def redeem(self, ticket: str) -> Seat | None:
        """Each ticket works once."""
        seat, expires_at = self._tickets.pop(ticket, (None, 0))
        return seat if expires_at > self._now() else None

    def cancel_guests(self, project_id: UUID) -> None:
        self._tickets = {
            ticket: (seat, expires_at)
            for ticket, (seat, expires_at) in self._tickets.items()
            if seat.is_owner or seat.project_id != project_id
        }
