import {
  MELODY_TRACK_IDS,
  type MelodyTrackId,
  type Pattern,
  TRACK_IDS,
  type TrackId,
} from "@/pattern/pattern";
import { getSemitones } from "@/pattern/scales";

/** Height of the drawing, in the units of the paths below. The width is up to whoever draws it. */
export const POSTER_HEIGHT = 460;

const SMALLEST_SCALE = 0.4;
const VOLUME_SCALE = 0.75;
/** A prime, so that similar beats end up with very different numbers of up to four digits. */
const NUMBER_LIMIT = 9973;
const NUMBER_DIGITS = 4;
const HASH_FACTOR = 31;

export type Ink = "a" | "b";

interface TrackArt {
  /** SVG path around its own center, so it can grow in place. */
  path: string;
  /** Height of that center on the poster. */
  y: number;
  ink: Ink;
}

const TRACK_ART: Readonly<Record<TrackId, TrackArt>> = {
  kick: { path: "M-116 0a116 116 0 1 1 232 0a116 116 0 0 1-232 0z", y: 312, ink: "a" },
  snare: { path: "M-34-216h68v432h-68z", y: 230, ink: "b" },
  clap: {
    path: "M-90-10a90 90 0 0 1 180 0zM-90 90a90 90 0 0 1 180 0z",
    y: 162,
    ink: "b",
  },
  closedHat: {
    path: "M-15-75h30v30h-30zM-15-15h30v30h-30zM-15 45h30v30h-30z",
    y: 109,
    ink: "a",
  },
  // The inner circle turns the other way, which leaves a hole.
  openHat: {
    path: "M-104 0a104 104 0 1 1 208 0a104 104 0 0 1-208 0zM-70 0a70 70 0 1 0 140 0a70 70 0 0 0-140 0z",
    y: 130,
    ink: "a",
  },
  lowTom: { path: "M-145 0a145 145 0 0 1 290 0z", y: 452, ink: "b" },
};

interface MelodyArt {
  /** Height of the lowest note on the poster. */
  lowestY: number;
  /** How much higher each semitone is. */
  semitoneHeight: number;
}

const MELODY_ART: Readonly<Record<MelodyTrackId, MelodyArt>> = {
  bass: { lowestY: 420, semitoneHeight: 10 },
  lead: { lowestY: 300, semitoneHeight: 14 },
};

const THINNEST_BAR = 16;
const VOLUME_BAR = 40;
const DOT_PATH = "M-20 0a20 20 0 1 1 40 0a20 20 0 0 1-40 0z";

export interface PosterShape {
  trackId: TrackId | MelodyTrackId;
  step: number;
  path: string;
  y: number;
  scale: number;
}

export interface DrumShape extends PosterShape {
  ink: Ink;
}

/** As wide as a step, so that notes in a row join into one line. */
export interface BassBar {
  step: number;
  /** Top of the bar. */
  y: number;
  height: number;
}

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
