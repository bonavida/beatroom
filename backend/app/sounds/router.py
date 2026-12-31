from collections.abc import Sequence
from typing import Annotated, Any
from uuid import UUID

from fastapi import APIRouter, Query, Response, status
from sqlalchemy import Row

from app.auth.dependencies import CurrentUserDep
from app.core.db import DbDep
from app.core.errors import ErrorResponse
from app.projects import service as projects_service
from app.projects.schemas import LinkToken
from app.rooms.dependencies import LobbyDep
from app.sounds import service
from app.sounds.dependencies import SoundFileDep
from app.sounds.models import Sound
from app.sounds.schemas import OwnSound, SoundInfo, SoundName

type Responses = dict[int | str, dict[str, Any]]

NOT_FOUND: Responses = {status.HTTP_404_NOT_FOUND: {"model": ErrorResponse}}
# FastAPI only describes the bodies that it reads and writes itself.
WAV_CONTENT = {"audio/wav": {"schema": {"type": "string", "format": "binary"}}}
AUDIO: Responses = {status.HTTP_200_OK: {"content": WAV_CONTENT}}
# A sound never changes, so whoever can hear it asks for it only once.
AUDIO_HEADERS = {
    "Cache-Control": "private, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
}


router = APIRouter(
    prefix="/sounds",
    tags=["sounds"],
    responses={status.HTTP_401_UNAUTHORIZED: {"model": ErrorResponse}},
)
# For anyone who has a link to a beat that uses the sound, without an account.
links_router = APIRouter(tags=["sounds"])


def _respond(audio: bytes) -> Response:
    return Response(audio, media_type="audio/wav", headers=AUDIO_HEADERS)


@router.get("", response_model=list[OwnSound])
async def list_sounds(user: CurrentUserDep, db: DbDep) -> Sequence[Row[UUID, str, int]]:
    """The oldest first, so that adding one does not move the rest."""
    return await service.list_sounds(db, user.id)


@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    response_model=SoundInfo,
    responses={
        status.HTTP_400_BAD_REQUEST: {"model": ErrorResponse},
        status.HTTP_409_CONFLICT: {"model": ErrorResponse},
        status.HTTP_413_CONTENT_TOO_LARGE: {"model": ErrorResponse},
        status.HTTP_507_INSUFFICIENT_STORAGE: {"model": ErrorResponse},
    },
    openapi_extra={"requestBody": {"required": True, "content": WAV_CONTENT}},
)
async def add_sound(
    user: CurrentUserDep, name: Annotated[SoundName, Query()], file: SoundFileDep, db: DbDep
) -> Sound:
    """The body is a WAV file with one channel, 16 bits and 44,100 samples a second."""
    return await service.add_sound(db, user.id, name, file)


@router.get("/{sound_id}/audio", response_class=Response, responses=AUDIO | NOT_FOUND)
async def get_sound_audio(sound_id: UUID, user: CurrentUserDep, db: DbDep) -> Response:
    return _respond(await service.get_audio(db, user.id, sound_id))


@router.delete("/{sound_id}", status_code=status.HTTP_204_NO_CONTENT, responses=NOT_FOUND)
async def delete_sound(sound_id: UUID, user: CurrentUserDep, db: DbDep, lobby: LobbyDep) -> None:
    """The tracks that use it go back to the sound of their kit."""
    await service.delete_sound(db, user.id, sound_id)
    lobby.remove_sound(sound_id)


@links_router.get(
    "/shared/{share_token}/sounds/{sound_id}/audio",
    response_class=Response,
    responses=AUDIO | NOT_FOUND,
)
async def get_shared_sound_audio(share_token: LinkToken, sound_id: UUID, db: DbDep) -> Response:
    project = await projects_service.get_shared_project(db, share_token)
    return _respond(await projects_service.get_sound_audio(db, project, sound_id))


@links_router.get(
    "/invites/{invite_token}/sounds/{sound_id}/audio",
    response_class=Response,
    responses=AUDIO | NOT_FOUND,
)
async def get_invited_sound_audio(invite_token: LinkToken, sound_id: UUID, db: DbDep) -> Response:
    project = await projects_service.get_invited_project(db, invite_token)
    return _respond(await projects_service.get_sound_audio(db, project, sound_id))
