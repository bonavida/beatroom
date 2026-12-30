"""Changes to a beat, as `frontend/src/pattern` defines them. Both are tested with the same cases.

A change says how something ends up, and not how it moves, so applying it twice is the same as once.
"""

from typing import Annotated, Literal, assert_never, get_args

from pydantic import Field
from pydantic.alias_generators import to_snake

from app.projects.pattern import (
    STEP_COUNT,
    Kit,
    Melody,
    MelodyTrack,
    MelodyTrackId,
    Note,
    Pattern,
    PatternPart,
    Scale,
    Swing,
    Tempo,
    Track,
    TrackId,
    Tracks,
    Volume,
)

StepIndex = Annotated[int, Field(ge=0, lt=STEP_COUNT)]


class StepChange(PatternPart):
    type: Literal["step"]
    track: TrackId
    step: StepIndex
    is_on: bool


class NoteChange(PatternPart):
    type: Literal["note"]
    track: MelodyTrackId
    step: StepIndex
    note: Note | None


class VolumeChange(PatternPart):
    type: Literal["volume"]
    track: TrackId | MelodyTrackId
    volume: Volume


class MutedChange(PatternPart):
    type: Literal["muted"]
    track: TrackId | MelodyTrackId
    muted: bool


class TempoChange(PatternPart):
    type: Literal["tempo"]
    tempo: Tempo


class SwingChange(PatternPart):
    type: Literal["swing"]
    swing: Swing


class KitChange(PatternPart):
    type: Literal["kit"]
    kit: Kit


class ScaleChange(PatternPart):
    type: Literal["scale"]
    scale: Scale


class ClearChange(PatternPart):
    """Empties every step."""

    type: Literal["clear"]


class RestoreChange(PatternPart):
    """Undoes a clear. Only fills empty steps, because others may have added some since then."""

    type: Literal["restore"]
    pattern: Pattern


type PatternChange = Annotated[
    StepChange
    | NoteChange
    | VolumeChange
    | MutedChange
    | TempoChange
    | SwingChange
    | KitChange
    | ScaleChange
    | ClearChange
    | RestoreChange,
    Field(discriminator="type"),
]


def _get_track(pattern: Pattern, track_id: TrackId) -> Track:
    track: Track = getattr(pattern.tracks, to_snake(track_id))
    return track


def _get_melody_track(pattern: Pattern, track_id: MelodyTrackId) -> MelodyTrack:
    track: MelodyTrack = getattr(pattern.melody, to_snake(track_id))
    return track


def _update_track(
    pattern: Pattern, track_id: TrackId | MelodyTrackId, **changes: object
) -> Pattern:
    group = "melody" if track_id in get_args(MelodyTrackId) else "tracks"
    tracks: Tracks | Melody = getattr(pattern, group)
    name = to_snake(track_id)
    track: Track | MelodyTrack = getattr(tracks, name)
    updated_tracks = tracks.model_copy(update={name: track.model_copy(update=changes)})
    return pattern.model_copy(update={group: updated_tracks})


def _clear(pattern: Pattern) -> Pattern:
    for track_id in get_args(TrackId):
        pattern = _update_track(pattern, track_id, steps=[False] * STEP_COUNT)
    for track_id in get_args(MelodyTrackId):
        pattern = _update_track(pattern, track_id, notes=[None] * STEP_COUNT)
    return pattern


def _restore(pattern: Pattern, before: Pattern) -> Pattern:
    for track_id in get_args(TrackId):
        steps = zip(
            _get_track(pattern, track_id).steps, _get_track(before, track_id).steps, strict=True
        )
        pattern = _update_track(pattern, track_id, steps=[now or then for now, then in steps])
    for track_id in get_args(MelodyTrackId):
        notes = zip(
            _get_melody_track(pattern, track_id).notes,
            _get_melody_track(before, track_id).notes,
            strict=True,
        )
        pattern = _update_track(
            pattern, track_id, notes=[then if now is None else now for now, then in notes]
        )
    return pattern


def _replace[Item](items: list[Item], index: int, item: Item) -> list[Item]:
    return [*items[:index], item, *items[index + 1 :]]


def apply_change(pattern: Pattern, change: PatternChange) -> Pattern:
    """Return a new pattern, and leave the given one as it was."""
    match change:
        case StepChange(track=track, step=step, is_on=is_on):
            steps = _replace(_get_track(pattern, track).steps, step, is_on)
            return _update_track(pattern, track, steps=steps)
        case NoteChange(track=track, step=step, note=note):
            notes = _replace(_get_melody_track(pattern, track).notes, step, note)
            return _update_track(pattern, track, notes=notes)
        case VolumeChange(track=track, volume=volume):
            return _update_track(pattern, track, volume=volume)
        case MutedChange(track=track, muted=muted):
            return _update_track(pattern, track, muted=muted)
        case TempoChange() | SwingChange() | KitChange() | ScaleChange():
            return pattern.model_copy(update=change.model_dump(exclude={"type"}))
        case ClearChange():
            return _clear(pattern)
        case RestoreChange(pattern=before):
            return _restore(pattern, before)
        case _:
            assert_never(change)
