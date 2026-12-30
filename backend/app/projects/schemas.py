from datetime import datetime
from typing import Annotated
from uuid import UUID

from pydantic import ConfigDict, StringConstraints

from app.core.schemas import CamelModel
from app.projects.pattern import Pattern

# Without control characters, which cannot be seen and PostgreSQL does not always accept.
type ProjectName = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True, min_length=1, max_length=60, pattern=r"^[^\x00-\x1f\x7f]*$"
    ),
]


# Only what a link can have, so that a strange one never reaches the database.
type LinkToken = Annotated[str, StringConstraints(pattern=r"^[A-Za-z0-9_-]+$")]


class ProjectCreate(CamelModel):
    name: ProjectName
    pattern: Pattern


class ProjectRename(CamelModel):
    """Refuses anything else, because a pattern is only changed in its room."""

    model_config = ConfigDict(extra="forbid")

    name: ProjectName


class SharedProject(CamelModel):
    model_config = ConfigDict(from_attributes=True)

    name: str
    pattern: Pattern


class OwnProject(SharedProject):
    id: UUID
    share_token: str | None
    invite_token: str | None
    updated_at: datetime
