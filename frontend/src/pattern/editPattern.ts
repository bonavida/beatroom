import { clamp } from "@/utils/clamp";
import {
  MAX_SWING,
  MAX_TEMPO,
  MAX_VOLUME,
  MELODY_TRACK_IDS,
  MIN_SWING,
  MIN_TEMPO,
  MIN_VOLUME,
  TRACK_IDS,
} from "./constants";
import { createEmptyNotes, createEmptySteps } from "./createPattern";
import type {
  KitId,
  MelodyTrack,
  MelodyTrackId,
  Mix,
  Pattern,
  ScaleId,
  Track,
  TrackId,
} from "./types";

const updateTrack = (pattern: Pattern, trackId: TrackId, changes: Partial<Track>): Pattern => ({
  ...pattern,
  tracks: { ...pattern.tracks, [trackId]: { ...pattern.tracks[trackId], ...changes } },
});

const updateMelodyTrack = (
  pattern: Pattern,
  trackId: MelodyTrackId,
  changes: Partial<MelodyTrack>,
): Pattern => ({
  ...pattern,
  melody: { ...pattern.melody, [trackId]: { ...pattern.melody[trackId], ...changes } },
});

const isMelodyTrackId = (trackId: TrackId | MelodyTrackId): trackId is MelodyTrackId =>
  MELODY_TRACK_IDS.some((id) => id === trackId);

const updateMix = (
  pattern: Pattern,
  trackId: TrackId | MelodyTrackId,
  changes: Partial<Mix>,
): Pattern =>
  isMelodyTrackId(trackId)
    ? updateMelodyTrack(pattern, trackId, changes)
    : updateTrack(pattern, trackId, changes);

export const setSteps = (pattern: Pattern, trackId: TrackId, steps: readonly boolean[]): Pattern =>
  updateTrack(pattern, trackId, { steps });

export const setStep = (pattern: Pattern, trackId: TrackId, step: number, isOn: boolean): Pattern =>
  setSteps(pattern, trackId, pattern.tracks[trackId].steps.with(step, isOn));

export const setNotes = (
  pattern: Pattern,
  trackId: MelodyTrackId,
  notes: readonly (number | null)[],
): Pattern => updateMelodyTrack(pattern, trackId, { notes });

/** Puts a note on a step, in place of the one it had, or leaves it silent. */
export const setNote = (
  pattern: Pattern,
  trackId: MelodyTrackId,
  step: number,
  note: number | null,
): Pattern => setNotes(pattern, trackId, pattern.melody[trackId].notes.with(step, note));

export const getMix = (pattern: Pattern, trackId: TrackId | MelodyTrackId): Mix =>
  isMelodyTrackId(trackId) ? pattern.melody[trackId] : pattern.tracks[trackId];

export const setVolume = (
  pattern: Pattern,
  trackId: TrackId | MelodyTrackId,
  volume: number,
): Pattern => updateMix(pattern, trackId, { volume: clamp(volume, MIN_VOLUME, MAX_VOLUME) });

export const setMuted = (
  pattern: Pattern,
  trackId: TrackId | MelodyTrackId,
  muted: boolean,
): Pattern => updateMix(pattern, trackId, { muted });

export const setTempo = (pattern: Pattern, tempo: number): Pattern => ({
  ...pattern,
  tempo: clamp(Math.round(tempo), MIN_TEMPO, MAX_TEMPO),
});

export const setSwing = (pattern: Pattern, swing: number): Pattern => ({
  ...pattern,
  swing: clamp(swing, MIN_SWING, MAX_SWING),
});

export const setKit = (pattern: Pattern, kit: KitId): Pattern => ({ ...pattern, kit });

export const setScale = (pattern: Pattern, scale: ScaleId): Pattern => ({ ...pattern, scale });

/** Silences every step of the drums and the melody, keeping everything else. */
export const clearSteps = (pattern: Pattern): Pattern => {
  const withoutDrums = TRACK_IDS.reduce(
    (cleared, trackId) => setSteps(cleared, trackId, createEmptySteps()),
    pattern,
  );
  return MELODY_TRACK_IDS.reduce(
    (cleared, trackId) => setNotes(cleared, trackId, createEmptyNotes()),
    withoutDrums,
  );
};

/** Brings back the steps from before a clear. Only fills empty ones, because others may have added some. */
export const restoreSteps = (pattern: Pattern, before: Pattern): Pattern => {
  const withDrums = TRACK_IDS.reduce((restored, trackId) => {
    const { steps } = before.tracks[trackId];
    return setSteps(
      restored,
      trackId,
      restored.tracks[trackId].steps.map((isOn, step) => isOn || steps[step] === true),
    );
  }, pattern);
  return MELODY_TRACK_IDS.reduce((restored, trackId) => {
    const { notes } = before.melody[trackId];
    return setNotes(
      restored,
      trackId,
      restored.melody[trackId].notes.map((note, step) => note ?? notes[step] ?? null),
    );
  }, withDrums);
};
