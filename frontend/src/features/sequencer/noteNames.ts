import type { MelodyTrackId } from "@/pattern/pattern";
import { getSemitones, type ScaleId } from "@/pattern/scales";

/** From C, where the octaves of written notes begin. */
const PITCH_NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"] as const;

/** Semitones from C up to A, the root of every scale. */
const ROOT_OFFSET = 9;

/** Octave of the lowest note of each track. */
const ROOT_OCTAVES: Readonly<Record<MelodyTrackId, number>> = { bass: 1, lead: 3 };

export interface NoteName {
  /** Such as "C♯". */
  pitch: string;
  /** Tells apart the notes of the grid with the same pitch, such as "C♯2" and "C♯3". */
  full: string;
}

/** The name of a row of the note grid. */
export const getNoteName = (trackId: MelodyTrackId, scale: ScaleId, note: number): NoteName => {
  const semitones = ROOT_OFFSET + getSemitones(scale, note);
  const pitch = PITCH_NAMES[semitones % PITCH_NAMES.length] ?? "";
  const octave = ROOT_OCTAVES[trackId] + Math.floor(semitones / PITCH_NAMES.length);

  return { pitch, full: `${pitch}${octave}` };
};
