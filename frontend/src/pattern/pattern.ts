import type { ScaleId } from "./scales";

export const STEP_COUNT = 16;
/** Rows of the note grid. */
export const NOTE_COUNT = 8;
export const MIN_TEMPO = 60;
export const MAX_TEMPO = 200;
export const DEFAULT_TEMPO = 100;
export const MIN_SWING = 0;
export const MAX_SWING = 1;
export const DEFAULT_SWING = MIN_SWING;
export const MIN_VOLUME = 0;
export const MAX_VOLUME = 1;
export const DEFAULT_VOLUME = 0.8;

/** Every drum track, in the order the grid shows them. */
export const TRACK_IDS = ["kick", "snare", "clap", "closedHat", "openHat", "lowTom"] as const;

export type TrackId = (typeof TRACK_IDS)[number];

/** Tracks that play notes instead of hits. */
export const MELODY_TRACK_IDS = ["bass", "lead"] as const;

export type MelodyTrackId = (typeof MELODY_TRACK_IDS)[number];

/** Sets of sounds for the same tracks. */
export const KIT_IDS = ["classic", "funk", "lofi"] as const;

export type KitId = (typeof KIT_IDS)[number];

export const DEFAULT_KIT: KitId = "classic";
export const DEFAULT_SCALE: ScaleId = "minor";

export interface Mix {
  readonly volume: number;
  readonly muted: boolean;
}

export interface Track extends Mix {
  /** Always `STEP_COUNT` long. */
  readonly steps: readonly boolean[];
}

export interface MelodyTrack extends Mix {
  /**
   * Always `STEP_COUNT` long. A note is its row in the scale rather than a pitch, so changing the scale
   * keeps the melody. A silent step is `null`, because JSON has no `undefined`.
   */
  readonly notes: readonly (number | null)[];
}

/** Plain data, so it can be stored and sent as JSON. Changes return a new pattern. */
export interface Pattern {
  readonly version: 2;
  /** Beats per minute. */
  readonly tempo: number;
  /** How late every second step is, from not at all to the most there is. */
  readonly swing: number;
  readonly kit: KitId;
  /** Shared by the melody tracks, so that they always fit together. */
  readonly scale: ScaleId;
  readonly tracks: Readonly<Record<TrackId, Track>>;
  readonly melody: Readonly<Record<MelodyTrackId, MelodyTrack>>;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const createEmptySteps = () => Array.from({ length: STEP_COUNT }, () => false);

const createEmptyNotes = () => Array.from({ length: STEP_COUNT }, () => null);

const createTrack = (): Track => ({
  steps: createEmptySteps(),
  volume: DEFAULT_VOLUME,
  muted: false,
});

const createMelodyTrack = (): MelodyTrack => ({
  notes: createEmptyNotes(),
  volume: DEFAULT_VOLUME,
  muted: false,
});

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

export const createPattern = (): Pattern => ({
  version: 2,
  tempo: DEFAULT_TEMPO,
  swing: DEFAULT_SWING,
  kit: DEFAULT_KIT,
  scale: DEFAULT_SCALE,
  tracks: {
    kick: createTrack(),
    snare: createTrack(),
    clap: createTrack(),
    closedHat: createTrack(),
    openHat: createTrack(),
    lowTom: createTrack(),
  },
  melody: {
    bass: createMelodyTrack(),
    lead: createMelodyTrack(),
  },
});

export const setSteps = (pattern: Pattern, trackId: TrackId, steps: readonly boolean[]): Pattern =>
  updateTrack(pattern, trackId, { steps });

export const toggleStep = (pattern: Pattern, trackId: TrackId, step: number): Pattern =>
  setSteps(
    pattern,
    trackId,
    pattern.tracks[trackId].steps.map((isOn, index) => (index === step ? !isOn : isOn)),
  );

export const setNotes = (
  pattern: Pattern,
  trackId: MelodyTrackId,
  notes: readonly (number | null)[],
): Pattern => updateMelodyTrack(pattern, trackId, { notes });

/** Puts a note on a step, in place of the one it had. The same note again leaves the step silent. */
export const toggleNote = (
  pattern: Pattern,
  trackId: MelodyTrackId,
  step: number,
  note: number,
): Pattern =>
  setNotes(
    pattern,
    trackId,
    pattern.melody[trackId].notes.map((current, index) => {
      if (index !== step) return current;
      return current === note ? null : note;
    }),
  );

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
