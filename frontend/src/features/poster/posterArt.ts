import { MELODY_TRACK_IDS, type Pattern, TRACK_IDS, type TrackId } from "@/pattern/pattern";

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

export interface PosterShape extends TrackArt {
  trackId: TrackId;
  step: number;
  scale: number;
}

/** What the beat prints: one shape for each step that can be heard, larger the louder it is. */
export const getPosterShapes = ({ tracks }: Pattern): readonly PosterShape[] =>
  TRACK_IDS.filter((trackId) => !tracks[trackId].muted && tracks[trackId].volume > 0).flatMap(
    (trackId) => {
      const { steps, volume } = tracks[trackId];
      const shape = { ...TRACK_ART[trackId], scale: SMALLEST_SCALE + volume * VOLUME_SCALE };
      return steps.flatMap((isOn, step) => (isOn ? [{ ...shape, trackId, step }] : []));
    },
  );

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
