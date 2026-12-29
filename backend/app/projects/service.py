import secrets
from collections.abc import Sequence
from datetime import UTC, datetime
from typing import Any
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.projects.errors import ProjectNotFound, TooManyProjects
from app.projects.models import Project
from app.projects.pattern import Pattern

MAX_PROJECTS = 100
SHARE_TOKEN_BYTES = 16


def _to_json(pattern: Pattern) -> dict[str, Any]:
    return pattern.model_dump(mode="json", by_alias=True)


async def list_projects(db: AsyncSession, owner_id: UUID) -> Sequence[Project]:
    projects = await db.scalars(
        select(Project).where(Project.owner_id == owner_id).order_by(Project.updated_at.desc())
    )
    return projects.all()


async def get_project(db: AsyncSession, owner_id: UUID, project_id: UUID) -> Project:
    """The only way to reach a project by its id, so nothing can forget to check the owner."""
    project = await db.scalar(
        select(Project).where(Project.id == project_id, Project.owner_id == owner_id)
    )
    if project is None:
        raise ProjectNotFound
    return project


async def create_project(db: AsyncSession, owner_id: UUID, name: str, pattern: Pattern) -> Project:
    count = await db.scalar(
        select(func.count()).select_from(Project).where(Project.owner_id == owner_id)
    )
    if count is not None and count >= MAX_PROJECTS:
        raise TooManyProjects(MAX_PROJECTS)
    project = Project(owner_id=owner_id, name=name, pattern=_to_json(pattern))
    db.add(project)
    await db.commit()
    return project


async def update_project(
    db: AsyncSession, owner_id: UUID, project_id: UUID, name: str | None, pattern: Pattern | None
) -> Project:
    project = await get_project(db, owner_id, project_id)
    if name is not None:
        project.name = name
    if pattern is not None:
        project.pattern = _to_json(pattern)
    project.updated_at = datetime.now(UTC)
    await db.commit()
    return project


async def delete_project(db: AsyncSession, owner_id: UUID, project_id: UUID) -> None:
    await db.delete(await get_project(db, owner_id, project_id))
    await db.commit()


async def share_project(db: AsyncSession, owner_id: UUID, project_id: UUID) -> Project:
    """Sharing twice keeps the link, which someone may already have."""
    project = await get_project(db, owner_id, project_id)
    if project.share_token is None:
        project.share_token = secrets.token_urlsafe(SHARE_TOKEN_BYTES)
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
