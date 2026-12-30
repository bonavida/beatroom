"""The only format of a sound: WAV with one channel, 16 bits and 44,100 samples per second.

The browser converts everything else before sending it.
"""

import wave
from io import BytesIO

from app.sounds.errors import InvalidSound

SAMPLE_RATE = 44_100
SAMPLE_BYTES = 2
MAX_SECONDS = 2
MAX_SAMPLES_BYTES = MAX_SECONDS * SAMPLE_RATE * SAMPLE_BYTES
# With space for the header, and for the notes that some programs add.
MAX_FILE_BYTES = MAX_SAMPLES_BYTES + 4096


def read_samples(file: bytes) -> bytes:
    """Take the samples out of a file, and leave behind anything else that it has."""
    try:
        with wave.open(BytesIO(file)) as wav:
            file_format = (wav.getnchannels(), wav.getsampwidth(), wav.getframerate())
            length = wav.getnframes() * SAMPLE_BYTES
            if file_format != (1, SAMPLE_BYTES, SAMPLE_RATE):
                raise InvalidSound("A sound needs one channel, 16 bits and 44,100 samples a second")
            if length == 0:
                raise InvalidSound("This sound is empty")
            if length > MAX_SAMPLES_BYTES:
                raise InvalidSound(f"A sound can last {MAX_SECONDS} seconds")
            samples: bytes = wav.readframes(wav.getnframes())
    # The last one is what `wave` raises for a part with a size that is not true.
    except (wave.Error, EOFError, RuntimeError) as error:
        raise InvalidSound("This file is not a sound in WAV format") from error
    if len(samples) != length:
        raise InvalidSound("This file is not complete")
    return samples


def write_wav(samples: bytes) -> bytes:
    file = BytesIO()
    with wave.open(file, "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(SAMPLE_BYTES)
        wav.setframerate(SAMPLE_RATE)
        wav.writeframes(samples)
    return file.getvalue()
