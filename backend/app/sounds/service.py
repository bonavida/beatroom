from collections.abc import Collection, Sequence
from uuid import UUID

from sqlalchemy import Row, delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.projects.models import ProjectSound
from app.sounds.errors import NoRoomForSounds, SoundNotFound, TooManySounds
from app.sounds.models import Sound
from app.sounds.wav import read_samples, write_wav

MAX_SOUNDS = 10
# About 530 MB. A full database would accept no changes to the beats either.
MAX_SOUNDS_IN_TOTAL = 3000


async def list_sounds(db: AsyncSession, owner_id: UUID) -> Sequence[Row[UUID, str, int]]:
    """Each one with the number of beats that use it."""
    # A beat can use the same sound on several tracks.
    project_count = func.count(ProjectSound.project_id.distinct()).label("project_count")
    sounds = await db.execute(
        select(Sound.id, Sound.name, project_count)
        .outerjoin(ProjectSound, ProjectSound.sound_id == Sound.id)
        .where(Sound.owner_id == owner_id)
        .group_by(Sound.id)
        .order_by(Sound.created_at)
    )
    return sounds.all()


async def get_sounds(
    db: AsyncSession, owner_id: UUID, sound_ids: Collection[UUID]
) -> dict[UUID, Sound]:
    """By id, without their audio. All of them have to be of this owner."""
    if not sound_ids:
        return {}
    sounds = await db.scalars(
        select(Sound).where(Sound.id.in_(sound_ids), Sound.owner_id == owner_id)
    )
    sounds_by_id = {sound.id: sound for sound in sounds}
    if any(sound_id not in sounds_by_id for sound_id in sound_ids):
        raise SoundNotFound
    return sounds_by_id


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
