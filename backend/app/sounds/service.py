from collections.abc import Sequence
from uuid import UUID

from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.sounds.errors import NoRoomForSounds, SoundNotFound, TooManySounds
from app.sounds.models import Sound
from app.sounds.wav import read_samples, write_wav

MAX_SOUNDS = 10
# About 530 MB. A full database would accept no changes to the beats either.
MAX_SOUNDS_IN_TOTAL = 3000


async def list_sounds(db: AsyncSession, owner_id: UUID) -> Sequence[Sound]:
    sounds = await db.scalars(
        select(Sound).where(Sound.owner_id == owner_id).order_by(Sound.created_at)
    )
    return sounds.all()


async def add_sound(db: AsyncSession, owner_id: UUID, name: str, file: bytes) -> Sound:
    samples = read_samples(file)
    total, own = (
        await db.execute(
            select(func.count(), func.count().filter(Sound.owner_id == owner_id)).select_from(Sound)
        )
    ).one()
    if own >= MAX_SOUNDS:
        raise TooManySounds(MAX_SOUNDS)
    if total >= MAX_SOUNDS_IN_TOTAL:
        raise NoRoomForSounds
    sound = Sound(owner_id=owner_id, name=name, samples=samples)
    db.add(sound)
    await db.commit()
    return sound


async def get_audio(db: AsyncSession, owner_id: UUID, sound_id: UUID) -> bytes:
    samples = await db.scalar(
        select(Sound.samples).where(Sound.id == sound_id, Sound.owner_id == owner_id)
    )
    if samples is None:
        raise SoundNotFound
    return write_wav(samples)


async def delete_sound(db: AsyncSession, owner_id: UUID, sound_id: UUID) -> None:
    deleted_id = await db.scalar(
        delete(Sound).where(Sound.id == sound_id, Sound.owner_id == owner_id).returning(Sound.id)
    )
    if deleted_id is None:
        raise SoundNotFound
    await db.commit()
