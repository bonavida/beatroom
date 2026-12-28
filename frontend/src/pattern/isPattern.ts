import {
  KIT_IDS,
  MAX_TEMPO,
  MAX_VOLUME,
  MIN_TEMPO,
  MIN_VOLUME,
  type Pattern,
  STEP_COUNT,
  type Track,
  TRACK_IDS,
} from "./pattern";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isNumberBetween = (value: unknown, min: number, max: number) =>
  typeof value === "number" && value >= min && value <= max;

const isTrack = (value: unknown): value is Track =>
  isRecord(value) &&
  Array.isArray(value.steps) &&
  value.steps.length === STEP_COUNT &&
  value.steps.every((step) => typeof step === "boolean") &&
  isNumberBetween(value.volume, MIN_VOLUME, MAX_VOLUME) &&
  typeof value.muted === "boolean";

/** Checks data from outside the app, which may be damaged or come from another version. */
export const isPattern = (value: unknown): value is Pattern => {
  if (!isRecord(value) || !isRecord(value.tracks)) return false;

  const { version, tempo, kit, tracks } = value;
  return (
    version === 1 &&
    Number.isInteger(tempo) &&
    isNumberBetween(tempo, MIN_TEMPO, MAX_TEMPO) &&
    KIT_IDS.some((id) => id === kit) &&
    TRACK_IDS.every((trackId) => isTrack(tracks[trackId]))
  );
};
