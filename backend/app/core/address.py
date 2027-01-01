import secrets
from ipaddress import IPv6Address, IPv6Network, ip_address
from typing import Annotated

from fastapi import Depends, Request
from starlette.datastructures import Headers

from app.core.config import Settings

PROXY_SECRET_HEADER = "X-Proxy-Secret"  # noqa: S105
VERCEL_ADDRESS_HEADER = "X-Vercel-Forwarded-For"
NORTHFLANK_ADDRESS_HEADER = "X-Envoy-External-Address"

# One connection to the internet has all the addresses that start with the same 64 bits.
IPV6_PREFIX = 64


def _is_from_vercel(headers: Headers, secret: str) -> bool:
    received = headers.get(PROXY_SECRET_HEADER, "")
    return secrets.compare_digest(received.encode(), secret.encode())


def _get_network(address: str) -> str | None:
    try:
        ip = ip_address(address.strip())
    except ValueError:
        return None
    if not isinstance(ip, IPv6Address):
        return str(ip)
    if ip.ipv4_mapped:
        return str(ip.ipv4_mapped)
    return str(IPv6Network((ip, IPV6_PREFIX), strict=False))


def find_address(headers: Headers, settings: Settings) -> str | None:
    """Say where a request comes from, believing only the headers that visitors cannot write.

    Requests come through Vercel, which adds a secret, or straight to Northflank, which writes the
    address of whoever connects. Without the secret, all those of Vercel would look like one person.
    """
    if settings.proxy_secret is None:
        return None
    is_from_vercel = _is_from_vercel(headers, settings.proxy_secret.get_secret_value())
    header = VERCEL_ADDRESS_HEADER if is_from_vercel else NORTHFLANK_ADDRESS_HEADER
    return _get_network(headers.get(header, ""))


def get_address(request: Request) -> str | None:
    return find_address(request.headers, request.app.state.settings)


AddressDep = Annotated[str | None, Depends(get_address)]
