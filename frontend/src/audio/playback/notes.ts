import { ROOT_HERTZ } from "@/audio/constants";
import type { Note } from "@/audio/types";
import { MELODY_TRACK_IDS, SEMITONES_PER_OCTAVE } from "@/pattern/constants";
import { getSemitones } from "@/pattern/scales";
import type { MelodyTrackId, Pattern, ScaleId } from "@/pattern/types";

/** The pitch of a row of the note grid. An octave is twice the frequency, divided into 12 equal steps. */
export const getHertz = (trackId: MelodyTrackId, scale: ScaleId, note: number): number =>
  ROOT_HERTZ[trackId] * 2 ** (getSemitones(scale, note) / SEMITONES_PER_OCTAVE);

/** What bass and lead have to play on a step, leaving out muted and silent tracks. */
export const getNotes = ({ melody, scale }: Pattern, step: number): readonly Note[] =>
  MELODY_TRACK_IDS.flatMap((trackId) => {
    const { notes, muted, volume } = melody[trackId];
    const note = notes[step] ?? null;
    if (note === null || muted || volume === 0) return [];

    return [{ trackId, hertz: getHertz(trackId, scale, note), strength: volume }];
  });
