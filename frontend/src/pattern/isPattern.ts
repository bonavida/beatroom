import {
  KIT_IDS,
  MAX_SWING,
  MAX_TEMPO,
  MAX_VOLUME,
  MELODY_TRACK_IDS,
  type MelodyTrack,
  MIN_SWING,
  MIN_TEMPO,
  MIN_VOLUME,
  NOTE_COUNT,
  type Pattern,
  STEP_COUNT,
  type Track,
  TRACK_IDS,
} from "./pattern";
import { SCALE_IDS } from "./scales";

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isNumberBetween = (value: unknown, min: number, max: number) =>
  typeof value === "number" && value >= min && value <= max;

const isListOfSteps = (value: unknown, isStep: (step: unknown) => boolean) =>
  Array.isArray(value) && value.length === STEP_COUNT && value.every(isStep);

const isNote = (value: unknown) =>
  value === null || (Number.isInteger(value) && isNumberBetween(value, 0, NOTE_COUNT - 1));

const hasMix = ({ volume, muted }: Record<string, unknown>) =>
  isNumberBetween(volume, MIN_VOLUME, MAX_VOLUME) && typeof muted === "boolean";

const isTrack = (value: unknown): value is Track =>
  isRecord(value) &&
  isListOfSteps(value.steps, (step) => typeof step === "boolean") &&
  hasMix(value);

const isMelodyTrack = (value: unknown): value is MelodyTrack =>
  isRecord(value) && isListOfSteps(value.notes, isNote) && hasMix(value);

/** Checks data from outside the app, which may be damaged or come from another version. */
export const isPattern = (value: unknown): value is Pattern => {
  if (!isRecord(value) || !isRecord(value.tracks) || !isRecord(value.melody)) return false;

  const { version, tempo, swing, kit, scale, tracks, melody } = value;
  return (
    version === 2 &&
    Number.isInteger(tempo) &&
    isNumberBetween(tempo, MIN_TEMPO, MAX_TEMPO) &&
    isNumberBetween(swing, MIN_SWING, MAX_SWING) &&
    KIT_IDS.some((id) => id === kit) &&
    SCALE_IDS.some((id) => id === scale) &&
    TRACK_IDS.every((trackId) => isTrack(tracks[trackId])) &&
    MELODY_TRACK_IDS.every((trackId) => isMelodyTrack(melody[trackId]))
  );
};
