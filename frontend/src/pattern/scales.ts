/** Sets of notes that sound right together, whatever the order. */
export const SCALE_IDS = ["minor", "major", "japanese"] as const;

export type ScaleId = (typeof SCALE_IDS)[number];

const SEMITONES_PER_OCTAVE = 12;

/** Semitones above the root within one octave. With five notes, few of them clash. */
const SCALE_SEMITONES: Readonly<Record<ScaleId, readonly number[]>> = {
  minor: [0, 3, 5, 7, 10],
  major: [0, 2, 4, 7, 9],
  japanese: [0, 2, 3, 7, 8],
};

/** Semitones from the root to a note, given by its row in the scale. It continues into the next octaves. */
export const getSemitones = (scale: ScaleId, note: number): number => {
  const semitones = SCALE_SEMITONES[scale];
  const octave = Math.floor(note / semitones.length);

  return (semitones[note % semitones.length] ?? 0) + octave * SEMITONES_PER_OCTAVE;
};
