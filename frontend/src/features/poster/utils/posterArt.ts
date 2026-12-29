import {
  DOT_PATH,
  MELODY_ART,
  SMALLEST_SCALE,
  THINNEST_BAR,
  TRACK_ART,
  VOLUME_BAR,
  VOLUME_SCALE,
} from "@/features/poster/constants";
import type { BassBar, DrumShape, PosterShape } from "@/features/poster/types";
import { TRACK_IDS } from "@/pattern/constants";
import { getSemitones } from "@/pattern/scales";
import type { MelodyTrackId, Pattern } from "@/pattern/types";

const getScale = (volume: number) => SMALLEST_SCALE + volume * VOLUME_SCALE;

/** What the drums print: one shape for each step that can be heard, larger the louder it is. */
export const getDrumShapes = ({ tracks }: Pattern): readonly DrumShape[] =>
  TRACK_IDS.filter((trackId) => !tracks[trackId].muted && tracks[trackId].volume > 0).flatMap(
    (trackId) => {
      const { steps, volume } = tracks[trackId];
      const shape = { ...TRACK_ART[trackId], scale: getScale(volume) };
      return steps.flatMap((isOn, step) => (isOn ? [{ ...shape, trackId, step }] : []));
    },
  );

/** Where the notes of a track go, placed by pitch: a different scale also changes the drawing. */
const getNotePositions = ({ melody, scale }: Pattern, trackId: MelodyTrackId) => {
  const { notes, volume, muted } = melody[trackId];
  const { lowestY, semitoneHeight } = MELODY_ART[trackId];
  if (muted || volume === 0) return [];

  return notes.flatMap((note, step) =>
    note === null ? [] : [{ step, y: lowestY - getSemitones(scale, note) * semitoneHeight }],
  );
};

export const getBassBars = (pattern: Pattern): readonly BassBar[] => {
  const height = THINNEST_BAR + pattern.melody.bass.volume * VOLUME_BAR;
  return getNotePositions(pattern, "bass").map(({ step, y }) => ({
    step,
    y: y - height / 2,
    height,
  }));
};

export const getLeadDots = (pattern: Pattern): readonly PosterShape[] => {
  const scale = getScale(pattern.melody.lead.volume);
  return getNotePositions(pattern, "lead").map((position) => ({
    ...position,
    trackId: "lead",
    path: DOT_PATH,
    scale,
  }));
};
