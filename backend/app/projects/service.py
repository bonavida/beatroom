import secrets
from collections.abc import Mapping, Sequence
from datetime import UTC, datetime
from typing import Any
from uuid import UUID

from sqlalchemy import delete, func, select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.projects.errors import ProjectNotFound, TooManyProjects
from app.projects.models import Project, ProjectSound
from app.projects.pattern import Pattern, TrackId
from app.sounds import service as sounds_service
from app.sounds.errors import SoundNotFound

MAX_PROJECTS = 100
LINK_TOKEN_BYTES = 16


def _to_json(pattern: Pattern) -> dict[str, Any]:
    return pattern.model_dump(mode="json", by_alias=True)


async def list_projects(db: AsyncSession, owner_id: UUID) -> Sequence[Project]:
    projects = await db.scalars(
        select(Project).where(Project.owner_id == owner_id).order_by(Project.updated_at.desc())
    )
    return projects.all()


async def get_project(db: AsyncSession, owner_id: UUID, project_id: UUID) -> Project:
    """The way to reach a project by its id, so nothing can forget to check the owner."""
    project = await db.scalar(
        select(Project).where(Project.id == project_id, Project.owner_id == owner_id)
    )
    if project is None:
        raise ProjectNotFound
    return project


async def get_project_of_room(db: AsyncSession, project_id: UUID) -> Project:
    """For a room only: its tickets are what proves the access, and guests are not owners."""
    project = await db.get(Project, project_id)
    if project is None:
        raise ProjectNotFound
    return project


async def create_project(
    db: AsyncSession,
    owner_id: UUID,
    name: str,
    pattern: Pattern,
    sound_ids: Mapping[TrackId, UUID],
) -> Project:
    count = await db.scalar(
        select(func.count()).select_from(Project).where(Project.owner_id == owner_id)
    )
    if count is not None and count >= MAX_PROJECTS:
        raise TooManyProjects(MAX_PROJECTS)
    sounds = await sounds_service.get_sounds(db, owner_id, sound_ids.values())
    project = Project(
        owner_id=owner_id,
        name=name,
        pattern=_to_json(pattern),
        chosen_sounds=[
            ProjectSound(track=track, sound=sounds[sound_id])
            for track, sound_id in sound_ids.items()
        ],
    )
    db.add(project)
    await db.commit()
    return project


async def rename_project(db: AsyncSession, owner_id: UUID, project_id: UUID, name: str) -> Project:
    project = await get_project(db, owner_id, project_id)
    project.name = name
    project.updated_at = datetime.now(UTC)
    await db.commit()
    return project


async def save_pattern(db: AsyncSession, project_id: UUID, pattern: Pattern) -> bool:
    """For a room only. Return whether the project still exists."""
    saved_id = await db.scalar(
        update(Project)
        .where(Project.id == project_id)
        .values(pattern=_to_json(pattern), updated_at=datetime.now(UTC))
        .returning(Project.id)
    )
    await db.commit()
    return saved_id is not None


async def choose_sound(
    db: AsyncSession, owner_id: UUID, project_id: UUID, track: TrackId, sound_id: UUID
) -> Project:
    project = await get_project(db, owner_id, project_id)
    await sounds_service.get_sounds(db, owner_id, [sound_id])
    # In one step, because two choices for the same track can arrive at once.
    await db.execute(
        insert(ProjectSound)
        .values(project_id=project_id, track=track, sound_id=sound_id)
        .on_conflict_do_update(
            index_elements=[ProjectSound.project_id, ProjectSound.track],
            set_={"sound_id": sound_id},
        )
    )
    return await _finish_sound_change(db, project)


async def use_kit_sound(
    db: AsyncSession, owner_id: UUID, project_id: UUID, track: TrackId
) -> Project:
    project = await get_project(db, owner_id, project_id)
    await db.execute(
        delete(ProjectSound).where(
            ProjectSound.project_id == project_id, ProjectSound.track == track
        )
    )
    return await _finish_sound_change(db, project)


async def _finish_sound_change(db: AsyncSession, project: Project) -> Project:
    project.updated_at = datetime.now(UTC)
    await db.commit()
    # The sounds changed without going through the objects that are already loaded.
    return (
        await db.scalars(
            select(Project)
            .where(Project.id == project.id)
            .execution_options(populate_existing=True)
        )
    ).one()


async def get_sound_audio(db: AsyncSession, project: Project, sound_id: UUID) -> bytes:
    """For someone with a link, who can only hear what the beat uses now."""
    if all(chosen.sound_id != sound_id for chosen in project.chosen_sounds):
        raise SoundNotFound
    return await sounds_service.get_audio(db, project.owner_id, sound_id)


async def delete_project(db: AsyncSession, owner_id: UUID, project_id: UUID) -> None:
    await db.delete(await get_project(db, owner_id, project_id))
    await db.commit()


async def share_project(db: AsyncSession, owner_id: UUID, project_id: UUID) -> Project:
    """Sharing twice keeps the link, which someone may already have."""
    project = await get_project(db, owner_id, project_id)
    if project.share_token is None:
        project.share_token = secrets.token_urlsafe(LINK_TOKEN_BYTES)
        await db.commit()
    return project


async def stop_sharing_project(db: AsyncSession, owner_id: UUID, project_id: UUID) -> None:
    project = await get_project(db, owner_id, project_id)
    project.share_token = None
    await db.commit()


async def get_shared_project(db: AsyncSession, share_token: str) -> Project:
    project = await db.scalar(select(Project).where(Project.share_token == share_token))
    if project is None:
        raise ProjectNotFound
    return project


async def invite_to_project(db: AsyncSession, owner_id: UUID, project_id: UUID) -> Project:
    """Inviting twice keeps the link too."""
    project = await get_project(db, owner_id, project_id)
    if project.invite_token is None:
        project.invite_token = secrets.token_urlsafe(LINK_TOKEN_BYTES)
        await db.commit()
    return project


async def stop_inviting_to_project(db: AsyncSession, owner_id: UUID, project_id: UUID) -> None:
    project = await get_project(db, owner_id, project_id)
    project.invite_token = None
    await db.commit()


async def get_invited_project(db: AsyncSession, invite_token: str) -> Project:
    project = await db.scalar(select(Project).where(Project.invite_token == invite_token))
    if project is None:
        raise ProjectNotFound
    return project
