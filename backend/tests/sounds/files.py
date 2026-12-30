import wave
from io import BytesIO

from app.sounds.wav import SAMPLE_BYTES, SAMPLE_RATE

# A ramp, where a missing or repeated sample would be noticed.
SAMPLES = b"".join(index.to_bytes(SAMPLE_BYTES, "little") for index in range(1000))


def create_wav(
    samples: bytes = SAMPLES,
    channels: int = 1,
    sample_bytes: int = SAMPLE_BYTES,
    sample_rate: int = SAMPLE_RATE,
) -> bytes:
    file = BytesIO()
    with wave.open(file, "wb") as wav:
        wav.setnchannels(channels)
        wav.setsampwidth(sample_bytes)
        wav.setframerate(sample_rate)
        wav.writeframes(samples)
    return file.getvalue()
