from datetime import datetime
from typing import Annotated
from uuid import UUID

from pydantic import ConfigDict, Field, StringConstraints

from app.core.schemas import VISIBLE_TEXT, CamelModel
from app.projects.pattern import Pattern, TrackId
from app.sounds.schemas import SoundInfo

type ProjectName = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=60, pattern=VISIBLE_TEXT),
]


# Only what a link can have, so that a strange one never reaches the database.
type LinkToken = Annotated[str, StringConstraints(pattern=r"^[A-Za-z0-9_-]+$")]


class ProjectCreate(CamelModel):
    name: ProjectName
    pattern: Pattern
    # For a copy of a beat that has some.
    sounds: dict[TrackId, UUID] = Field(default_factory=dict)


class SoundChoice(CamelModel):
    sound_id: UUID


class ProjectRename(CamelModel):
    """Refuses anything else, because a pattern is only changed in its room."""

    model_config = ConfigDict(extra="forbid")

    name: ProjectName


class SharedProject(CamelModel):
    model_config = ConfigDict(from_attributes=True)

    name: str
    pattern: Pattern
    # Only the tracks that do not play the sound of their kit.
    sounds: dict[TrackId, SoundInfo]


class OwnProject(SharedProject):
    id: UUID
    share_token: str | None
    invite_token: str | None
    updated_at: datetime
