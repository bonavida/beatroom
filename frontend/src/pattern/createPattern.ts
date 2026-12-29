import {
  DEFAULT_KIT,
  DEFAULT_SCALE,
  DEFAULT_SWING,
  DEFAULT_TEMPO,
  DEFAULT_VOLUME,
  STEP_COUNT,
} from "./constants";
import type { MelodyTrack, Pattern, Track } from "./types";

export const createEmptySteps = (): readonly boolean[] =>
  Array.from({ length: STEP_COUNT }, () => false);

export const createEmptyNotes = (): readonly null[] =>
  Array.from({ length: STEP_COUNT }, () => null);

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
