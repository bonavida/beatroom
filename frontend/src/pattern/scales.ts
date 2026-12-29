import { SCALE_SEMITONES, SEMITONES_PER_OCTAVE } from "./constants";
import type { ScaleId } from "./types";

/** Semitones from the root to a note, given by its row in the scale. It continues into the next octaves. */
export const getSemitones = (scale: ScaleId, note: number): number => {
  const semitones = SCALE_SEMITONES[scale];
  const octave = Math.floor(note / semitones.length);

  return (semitones[note % semitones.length] ?? 0) + octave * SEMITONES_PER_OCTAVE;
};
