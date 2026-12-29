from app.core.errors import DomainError
from app.error_handler import STATUS_BY_ERROR


def test_every_domain_error_has_a_status() -> None:
    assert set(STATUS_BY_ERROR) == set(DomainError.__subclasses__())
