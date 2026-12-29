"""The beat, as `frontend/src/pattern` defines it. Both sides are tested with the same cases."""

from typing import Annotated, Literal

from pydantic import ConfigDict, Field

from app.core.schemas import CamelModel

STEP_COUNT = 16
NOTE_COUNT = 8

type Steps[T] = Annotated[list[T], Field(min_length=STEP_COUNT, max_length=STEP_COUNT)]


class _PatternPart(CamelModel):
    """Takes nothing that the app would not write, because it is stored as it comes."""

    model_config = ConfigDict(strict=True, extra="forbid", allow_inf_nan=False)


class _Mix(_PatternPart):
    volume: Annotated[float, Field(ge=0, le=1)]
    muted: bool


class Track(_Mix):
    steps: Steps[bool]


class MelodyTrack(_Mix):
    notes: Steps[Annotated[int, Field(ge=0, lt=NOTE_COUNT)] | None]


class Tracks(_PatternPart):
    kick: Track
    snare: Track
    clap: Track
    closed_hat: Track
    open_hat: Track
    low_tom: Track


class Melody(_PatternPart):
    bass: MelodyTrack
    lead: MelodyTrack


class Pattern(_PatternPart):
    version: Literal[2]
    tempo: Annotated[int, Field(ge=60, le=200)]
    swing: Annotated[float, Field(ge=0, le=1)]
    kit: Literal["classic", "funk", "lofi"]
    scale: Literal["minor", "major", "japanese"]
    tracks: Tracks
    melody: Melody
