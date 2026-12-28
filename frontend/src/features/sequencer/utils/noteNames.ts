import { PITCH_NAMES, ROOT_OCTAVES, ROOT_OFFSET } from "@/features/sequencer/constants";
import type { NoteName } from "@/features/sequencer/types";
import type { MelodyTrackId } from "@/pattern/pattern";
import { getSemitones, type ScaleId } from "@/pattern/scales";

/** The name of a row of the note grid. */
export const getNoteName = (trackId: MelodyTrackId, scale: ScaleId, note: number): NoteName => {
  const semitones = ROOT_OFFSET + getSemitones(scale, note);
  const pitch = PITCH_NAMES[semitones % PITCH_NAMES.length] ?? "";
  const octave = ROOT_OCTAVES[trackId] + Math.floor(semitones / PITCH_NAMES.length);

  return { pitch, full: `${pitch}${octave}` };
};
