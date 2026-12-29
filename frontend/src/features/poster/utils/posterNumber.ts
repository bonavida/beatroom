import { HASH_FACTOR, NUMBER_DIGITS, NUMBER_LIMIT } from "@/features/poster/constants";
import { MELODY_TRACK_IDS, TRACK_IDS } from "@/pattern/constants";
import type { Pattern } from "@/pattern/types";

/** The same beat always gets the same number, whatever the order of the keys in the object. */
export const getPosterNumber = ({ tempo, swing, kit, scale, tracks, melody }: Pattern): string => {
  const description = JSON.stringify([
    tempo,
    swing,
    kit,
    scale,
    TRACK_IDS.map((trackId) => {
      const { steps, volume, muted } = tracks[trackId];
      return [steps, volume, muted];
    }),
    MELODY_TRACK_IDS.map((trackId) => {
      const { notes, volume, muted } = melody[trackId];
      return [notes, volume, muted];
    }),
  ]);
  const number = [...description].reduce(
    (hash, character) => (hash * HASH_FACTOR + character.charCodeAt(0)) % NUMBER_LIMIT,
    0,
  );

  return String(number).padStart(NUMBER_DIGITS, "0");
};
