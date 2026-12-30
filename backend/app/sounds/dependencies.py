from typing import Annotated

from fastapi import Depends, Request

from app.sounds.errors import SoundTooLarge
from app.sounds.wav import MAX_FILE_BYTES


async def get_sound_file(request: Request) -> bytes:
    """Stop reading as soon as it is too large, whatever size the request says it has."""
    file = bytearray()
    async for chunk in request.stream():
        file += chunk
        if len(file) > MAX_FILE_BYTES:
            raise SoundTooLarge
    return bytes(file)


SoundFileDep = Annotated[bytes, Depends(get_sound_file)]
