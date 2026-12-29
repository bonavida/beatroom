import pytest

from app.core.db import get_connection


def test_accepts_the_url_that_neon_gives() -> None:
    url, connect_args = get_connection(
        "postgresql://user:secret@example.neon.tech/beatroom?sslmode=require&channel_binding=require"
    )

    assert (
        url.render_as_string(hide_password=False)
        == "postgresql+asyncpg://user:secret@example.neon.tech/beatroom"
    )
    assert connect_args["ssl"] is True


@pytest.mark.parametrize("options", ["", "?sslmode=disable"])
def test_does_not_encrypt_a_local_connection(options: str) -> None:
    _, connect_args = get_connection(f"postgresql+asyncpg://user@localhost/beatroom{options}")

    assert connect_args["ssl"] is False
