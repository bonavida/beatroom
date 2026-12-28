export const STEP_COUNT = 16;
export const MIN_TEMPO = 60;
export const MAX_TEMPO = 200;
export const DEFAULT_TEMPO = 100;
export const MIN_VOLUME = 0;
export const MAX_VOLUME = 1;
export const DEFAULT_VOLUME = 0.8;

/** Every track, in the order the grid shows them. */
export const TRACK_IDS = ["kick", "snare", "clap", "closedHat", "openHat", "lowTom"] as const;

export type TrackId = (typeof TRACK_IDS)[number];

/** Sets of sounds for the same tracks. */
export const KIT_IDS = ["classic", "funk", "lofi"] as const;

export type KitId = (typeof KIT_IDS)[number];

export const DEFAULT_KIT: KitId = "classic";

export interface Track {
  /** Always `STEP_COUNT` long. */
  readonly steps: readonly boolean[];
  readonly volume: number;
  readonly muted: boolean;
}

/** Plain data, so it can be stored and sent as JSON. Changes return a new pattern. */
export interface Pattern {
  readonly version: 1;
  /** Beats per minute. */
  readonly tempo: number;
  readonly kit: KitId;
  readonly tracks: Readonly<Record<TrackId, Track>>;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const createEmptySteps = () => Array.from({ length: STEP_COUNT }, () => false);

const createTrack = (): Track => ({
  steps: createEmptySteps(),
  volume: DEFAULT_VOLUME,
  muted: false,
});

const updateTrack = (pattern: Pattern, trackId: TrackId, changes: Partial<Track>): Pattern => ({
  ...pattern,
  tracks: { ...pattern.tracks, [trackId]: { ...pattern.tracks[trackId], ...changes } },
});

export const createPattern = (): Pattern => ({
  version: 1,
  tempo: DEFAULT_TEMPO,
  kit: DEFAULT_KIT,
  tracks: {
    kick: createTrack(),
    snare: createTrack(),
    clap: createTrack(),
    closedHat: createTrack(),
    openHat: createTrack(),
    lowTom: createTrack(),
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

export const setVolume = (pattern: Pattern, trackId: TrackId, volume: number): Pattern =>
  updateTrack(pattern, trackId, { volume: clamp(volume, MIN_VOLUME, MAX_VOLUME) });

export const setMuted = (pattern: Pattern, trackId: TrackId, muted: boolean): Pattern =>
  updateTrack(pattern, trackId, { muted });

export const setTempo = (pattern: Pattern, tempo: number): Pattern => ({
  ...pattern,
  tempo: clamp(Math.round(tempo), MIN_TEMPO, MAX_TEMPO),
});

export const setKit = (pattern: Pattern, kit: KitId): Pattern => ({ ...pattern, kit });

/** Turns every step off, keeping the tempo, the kit and the mix. */
export const clearSteps = (pattern: Pattern): Pattern =>
  TRACK_IDS.reduce((cleared, trackId) => setSteps(cleared, trackId, createEmptySteps()), pattern);
