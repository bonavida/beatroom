from collections.abc import Sequence
from typing import Any
from uuid import UUID

from fastapi import APIRouter, status

from app.auth.dependencies import CurrentUserDep
from app.core.db import DbDep
from app.core.errors import ErrorResponse
from app.projects import service
from app.projects.models import Project
from app.projects.schemas import (
    LinkToken,
    OwnProject,
    ProjectCreate,
    ProjectUpdate,
    SharedProject,
)
from app.rooms.dependencies import LobbyDep

type Responses = dict[int | str, dict[str, Any]]

NOT_FOUND: Responses = {status.HTTP_404_NOT_FOUND: {"model": ErrorResponse}}

router = APIRouter(
    prefix="/projects",
    tags=["projects"],
    responses={status.HTTP_401_UNAUTHORIZED: {"model": ErrorResponse}},
)
shared_router = APIRouter(prefix="/shared", tags=["shared"])


@router.get("", response_model=list[OwnProject])
async def list_projects(user: CurrentUserDep, db: DbDep) -> Sequence[Project]:
    """The last edited first. It includes the patterns, because the list draws their posters."""
    return await service.list_projects(db, user.id)


@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    response_model=OwnProject,
    responses={status.HTTP_409_CONFLICT: {"model": ErrorResponse}},
)
async def create_project(body: ProjectCreate, user: CurrentUserDep, db: DbDep) -> Project:
    return await service.create_project(db, user.id, body.name, body.pattern)


@router.get("/{project_id}", response_model=OwnProject, responses=NOT_FOUND)
async def get_project(project_id: UUID, user: CurrentUserDep, db: DbDep) -> Project:
    return await service.get_project(db, user.id, project_id)


@router.patch("/{project_id}", response_model=OwnProject, responses=NOT_FOUND)
async def update_project(
    project_id: UUID, body: ProjectUpdate, user: CurrentUserDep, db: DbDep, lobby: LobbyDep
) -> Project:
    project = await service.update_project(db, user.id, project_id, body.name, body.pattern)
    lobby.rename(project_id, project.name)
    return project


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT, responses=NOT_FOUND)
async def delete_project(
    project_id: UUID, user: CurrentUserDep, db: DbDep, lobby: LobbyDep
) -> None:
    await service.delete_project(db, user.id, project_id)
    lobby.remove_project(project_id)


@router.put("/{project_id}/share", response_model=OwnProject, responses=NOT_FOUND)
async def share_project(project_id: UUID, user: CurrentUserDep, db: DbDep) -> Project:
    return await service.share_project(db, user.id, project_id)


@router.delete("/{project_id}/share", status_code=status.HTTP_204_NO_CONTENT, responses=NOT_FOUND)
async def stop_sharing_project(project_id: UUID, user: CurrentUserDep, db: DbDep) -> None:
    await service.stop_sharing_project(db, user.id, project_id)


@router.put("/{project_id}/invite", response_model=OwnProject, responses=NOT_FOUND)
async def invite_to_project(project_id: UUID, user: CurrentUserDep, db: DbDep) -> Project:
    return await service.invite_to_project(db, user.id, project_id)


@router.delete("/{project_id}/invite", status_code=status.HTTP_204_NO_CONTENT, responses=NOT_FOUND)
async def stop_inviting_to_project(
    project_id: UUID, user: CurrentUserDep, db: DbDep, lobby: LobbyDep
) -> None:
    """Also removes the guests who are in the room."""
    await service.stop_inviting_to_project(db, user.id, project_id)
    lobby.remove_guests(project_id)


@shared_router.get("/{share_token}", response_model=SharedProject, responses=NOT_FOUND)
async def get_shared_project(share_token: LinkToken, db: DbDep) -> Project:
    """For anyone who has the link, without an account."""
    return await service.get_shared_project(db, share_token)
