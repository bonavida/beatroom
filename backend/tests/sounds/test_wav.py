import random

import pytest

from app.sounds.errors import InvalidSound
from app.sounds.wav import MAX_FILE_BYTES, MAX_SAMPLES_BYTES, read_samples, write_wav
from tests.sounds.files import SAMPLES, create_wav


def test_reads_what_it_writes() -> None:
    assert write_wav(SAMPLES) == create_wav(SAMPLES)
    assert read_samples(write_wav(SAMPLES)) == SAMPLES


def test_leaves_behind_anything_that_is_not_sound() -> None:
    wav = create_wav()
    note = b"LIST" + (8).to_bytes(4, "little") + b"<script>"
    size = (len(wav) + len(note) - 8).to_bytes(4, "little")
    before_the_samples = wav[:4] + size + wav[8:36] + note + wav[36:]

    assert read_samples(before_the_samples) == SAMPLES
    assert read_samples(wav + note + b"anything else") == SAMPLES


def test_accepts_up_to_two_seconds() -> None:
    longest = bytes(MAX_SAMPLES_BYTES)

    assert read_samples(create_wav(longest)) == longest
    assert len(create_wav(longest)) <= MAX_FILE_BYTES
    with pytest.raises(InvalidSound, match="2 seconds"):
        read_samples(create_wav(longest + bytes(2)))


@pytest.mark.parametrize(
    "file",
    [
        create_wav(channels=2),
        create_wav(sample_bytes=1),
        create_wav(sample_bytes=4),
        create_wav(sample_rate=48_000),
    ],
    ids=["two channels", "8 bits", "32 bits", "48,000 samples a second"],
)
def test_rejects_another_format(file: bytes) -> None:
    with pytest.raises(InvalidSound, match="one channel, 16 bits"):
        read_samples(file)


@pytest.mark.parametrize(
    ("file", "message"),
    [
        (b"", "not a sound"),
        (b"ID3\x04 an MP3 file", "not a sound"),
        (b"RIFF", "not a sound"),
        (create_wav()[:40], "not a sound"),
        (create_wav().replace(b"data", b"junk")[:-1], "not a sound"),
        (create_wav(b""), "empty"),
        (create_wav()[:-1], "not complete"),
        (create_wav()[:-100], "not complete"),
    ],
)
def test_rejects_a_damaged_file(file: bytes, message: str) -> None:
    with pytest.raises(InvalidSound, match=message):
        read_samples(file)


def test_random_damage_is_rejected_or_harmless() -> None:
    chance = random.Random(5)  # noqa: S311
    header = 44
    for _ in range(3000):
        file = bytearray(create_wav())
        for _ in range(chance.randint(1, 4)):
            file[chance.randrange(header)] = chance.randrange(256)
        try:
            samples = read_samples(bytes(file))
        except InvalidSound:
            continue
        assert 0 < len(samples) <= MAX_SAMPLES_BYTES
        assert len(samples) % 2 == 0
