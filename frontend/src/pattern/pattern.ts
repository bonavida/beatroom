export const STEP_COUNT = 16;
export const MIN_TEMPO = 60;
export const MAX_TEMPO = 200;
export const DEFAULT_TEMPO = 100;
export const DEFAULT_VOLUME = 0.8;

/** Every track, in the order the grid shows them. */
export const TRACK_IDS = ["kick", "snare", "clap", "closedHat", "openHat", "lowTom"] as const;

export type TrackId = (typeof TRACK_IDS)[number];

export interface Track {
  /** Always `STEP_COUNT` long. */
  readonly steps: readonly boolean[];
  /** From 0 to 1. */
  readonly volume: number;
  readonly muted: boolean;
}

/** Plain data, so it can be stored and sent as JSON. Changes return a new pattern. */
export interface Pattern {
  readonly version: 1;
  /** Beats per minute. */
  readonly tempo: number;
  readonly tracks: Readonly<Record<TrackId, Track>>;
}

export function createPattern(): Pattern {
  return {
    version: 1,
    tempo: DEFAULT_TEMPO,
    tracks: {
      kick: createTrack(),
      snare: createTrack(),
      clap: createTrack(),
      closedHat: createTrack(),
      openHat: createTrack(),
      lowTom: createTrack(),
    },
  };
}

export function toggleStep(pattern: Pattern, trackId: TrackId, step: number): Pattern {
  const steps = pattern.tracks[trackId].steps.map((on, index) => (index === step ? !on : on));
  return updateTrack(pattern, trackId, { steps });
}

export function setVolume(pattern: Pattern, trackId: TrackId, volume: number): Pattern {
  return updateTrack(pattern, trackId, { volume: clamp(volume, 0, 1) });
}

export function setMuted(pattern: Pattern, trackId: TrackId, muted: boolean): Pattern {
  return updateTrack(pattern, trackId, { muted });
}

export function setTempo(pattern: Pattern, tempo: number): Pattern {
  return { ...pattern, tempo: clamp(Math.round(tempo), MIN_TEMPO, MAX_TEMPO) };
}

/** Turns every step off, keeping the tempo and the mix. */
export function clearSteps(pattern: Pattern): Pattern {
  return TRACK_IDS.reduce(
    (cleared, trackId) => updateTrack(cleared, trackId, { steps: emptySteps() }),
    pattern,
  );
}

function createTrack(): Track {
  return { steps: emptySteps(), volume: DEFAULT_VOLUME, muted: false };
}

function emptySteps(): boolean[] {
  return Array.from({ length: STEP_COUNT }, () => false);
}

function updateTrack(pattern: Pattern, trackId: TrackId, changes: Partial<Track>): Pattern {
  const track = { ...pattern.tracks[trackId], ...changes };
  return { ...pattern, tracks: { ...pattern.tracks, [trackId]: track } };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
