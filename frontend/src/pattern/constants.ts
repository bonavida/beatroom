import type { KitId, ScaleId } from "./types";

/** Every drum track, in the order the grid shows them. */
export const TRACK_IDS = ["kick", "snare", "clap", "closedHat", "openHat", "lowTom"] as const;

/** Tracks that play notes instead of hits. */
export const MELODY_TRACK_IDS = ["bass", "lead"] as const;

/** Sets of sounds for the same tracks. */
export const KIT_IDS = ["classic", "funk", "lofi"] as const;

/** Sets of notes that sound right together, whatever the order. */
export const SCALE_IDS = ["minor", "major", "japanese"] as const;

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

export const DEFAULT_KIT: KitId = "classic";
export const DEFAULT_SCALE: ScaleId = "minor";

export const SEMITONES_PER_OCTAVE = 12;

/** Semitones above the root within one octave. With five notes, few of them clash. */
export const SCALE_SEMITONES: Readonly<Record<ScaleId, readonly number[]>> = {
  minor: [0, 3, 5, 7, 10],
  major: [0, 2, 4, 7, 9],
  japanese: [0, 2, 3, 7, 8],
};

/** At this delay the first step of a pair lasts twice as long as the second: the feel of a shuffle. */
export const MAX_SWING_DELAY = 1 / 3;
