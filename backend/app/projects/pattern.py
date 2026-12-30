"""The beat, as `frontend/src/pattern` defines it. Both sides are tested with the same cases."""

from typing import Annotated, Literal

from pydantic import ConfigDict, Field

from app.core.schemas import CamelModel

STEP_COUNT = 16
NOTE_COUNT = 8

TrackId = Literal["kick", "snare", "clap", "closedHat", "openHat", "lowTom"]
MelodyTrackId = Literal["bass", "lead"]
Kit = Literal["classic", "funk", "lofi"]
Scale = Literal["minor", "major", "japanese"]

Tempo = Annotated[int, Field(ge=60, le=200)]
Swing = Annotated[float, Field(ge=0, le=1)]
Volume = Annotated[float, Field(ge=0, le=1)]
Note = Annotated[int, Field(ge=0, lt=NOTE_COUNT)]

type Steps[T] = Annotated[list[T], Field(min_length=STEP_COUNT, max_length=STEP_COUNT)]


class PatternPart(CamelModel):
    """Takes nothing that the app would not write, because it is stored as it comes."""

    model_config = ConfigDict(strict=True, extra="forbid", allow_inf_nan=False)


class _Mix(PatternPart):
    volume: Volume
    muted: bool


class Track(_Mix):
    steps: Steps[bool]


class MelodyTrack(_Mix):
    notes: Steps[Note | None]


class Tracks(PatternPart):
    kick: Track
    snare: Track
    clap: Track
    closed_hat: Track
    open_hat: Track
    low_tom: Track


class Melody(PatternPart):
    bass: MelodyTrack
    lead: MelodyTrack


class Pattern(PatternPart):
    version: Literal[2]
    tempo: Tempo
    swing: Swing
    kit: Kit
    scale: Scale
    tracks: Tracks
    melody: Melody
