import asyncio

import pytest
from starlette.requests import Request
from starlette.types import Message

from app.sounds.dependencies import get_sound_file
from app.sounds.errors import SoundTooLarge
from app.sounds.wav import MAX_FILE_BYTES

CHUNK_BYTES = 10_000


def test_joins_the_parts_of_a_file() -> None:
    parts = [b"RI", b"", b"FF"]

    async def receive() -> Message:
        return {"type": "http.request", "body": parts.pop(0), "more_body": bool(parts)}

    assert asyncio.run(get_sound_file(Request({"type": "http"}, receive))) == b"RIFF"


def test_stops_reading_a_file_that_never_ends() -> None:
    received = 0

    async def receive() -> Message:
        nonlocal received
        received += CHUNK_BYTES
        return {"type": "http.request", "body": bytes(CHUNK_BYTES), "more_body": True}

    with pytest.raises(SoundTooLarge):
        asyncio.run(get_sound_file(Request({"type": "http"}, receive)))
    assert received <= MAX_FILE_BYTES + CHUNK_BYTES
