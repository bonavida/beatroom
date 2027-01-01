import pytest
from pydantic import SecretStr, ValidationError
from starlette.datastructures import Headers

from app.core.address import find_address
from app.core.config import Settings

SECRET = "s" * 32
SETTINGS = Settings(proxy_secret=SecretStr(SECRET))

VISITOR = "203.0.113.7"
OTHER = "198.51.100.1"


@pytest.mark.parametrize(
    ("headers", "address"),
    [
        # Through Vercel, which Northflank sees as the one who connects.
        (
            {
                "x-proxy-secret": SECRET,
                "x-vercel-forwarded-for": VISITOR,
                "x-envoy-external-address": OTHER,
            },
            VISITOR,
        ),
        # Straight to the API, saying that it comes from somewhere else.
        ({"x-vercel-forwarded-for": OTHER, "x-envoy-external-address": VISITOR}, VISITOR),
        (
            {
                "x-proxy-secret": "a guess",
                "x-vercel-forwarded-for": OTHER,
                "x-envoy-external-address": VISITOR,
            },
            VISITOR,
        ),
        ({"x-proxy-secret": "ñ", "x-envoy-external-address": VISITOR}, VISITOR),
        ({"x-envoy-external-address": "unknown"}, None),
        ({}, None),
    ],
)
def test_believes_only_what_visitors_cannot_write(
    headers: dict[str, str], address: str | None
) -> None:
    raw = [(name.encode(), value.encode("latin-1")) for name, value in headers.items()]

    assert find_address(Headers(raw=raw), SETTINGS) == address


@pytest.mark.parametrize(
    ("address", "network"),
    [
        ("2001:db8:1:2:aaaa::1", "2001:db8:1:2::/64"),
        ("2001:db8:1:2:bbbb::2", "2001:db8:1:2::/64"),
        ("2001:db8:1:3::1", "2001:db8:1:3::/64"),
        ("::ffff:203.0.113.7", VISITOR),
    ],
)
def test_all_the_addresses_of_one_connection_are_the_same(address: str, network: str) -> None:
    headers = Headers({"x-envoy-external-address": address})

    assert find_address(headers, SETTINGS) == network


def test_knows_no_address_without_the_secret() -> None:
    headers = Headers({"x-envoy-external-address": VISITOR})

    assert find_address(headers, Settings(proxy_secret=None)) is None


@pytest.mark.parametrize("secret", ["", "too-short"])
def test_does_not_start_with_a_secret_that_can_be_guessed(
    monkeypatch: pytest.MonkeyPatch, secret: str
) -> None:
    monkeypatch.setenv("BEATROOM_PROXY_SECRET", secret)

    with pytest.raises(ValidationError) as error:
        Settings()

    assert "too-short" not in str(error.value)
