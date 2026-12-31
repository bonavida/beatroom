from typing import Annotated
from uuid import UUID

from pydantic import ConfigDict, StringConstraints

from app.core.schemas import VISIBLE_TEXT, CamelModel

type SoundName = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=30, pattern=VISIBLE_TEXT),
]


class SoundInfo(CamelModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str


class OwnSound(SoundInfo):
    # How many beats would lose it.
    project_count: int
