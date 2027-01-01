import type { MelodyTrackId, TrackId } from "@/pattern/types";
import type { Ink, MelodyArt, TrackArt } from "./types";

/** Height of the drawing, in the units of the paths below. The width is up to whoever draws it. */
export const POSTER_HEIGHT = 460;

export const SMALLEST_SCALE = 0.4;
export const VOLUME_SCALE = 0.75;

export const THINNEST_BAR = 16;
export const VOLUME_BAR = 40;
export const DOT_PATH = "M-20 0a20 20 0 1 1 40 0a20 20 0 0 1-40 0z";

export const TRACK_ART: Readonly<Record<TrackId, TrackArt>> = {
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

export const MELODY_ART: Readonly<Record<MelodyTrackId, MelodyArt>> = {
  bass: { lowestY: 420, semitoneHeight: 10 },
  lead: { lowestY: 300, semitoneHeight: 14 },
};

export const INK_CLASSES: Readonly<Record<Ink, string>> = { a: "fill-ink-a", b: "fill-ink-b" };
export const FLASH_CLASSES = "animate-flash fill-content motion-reduce:hidden";
/** The dots of the lead already have the color of the flash, so they flash by growing. */
export const LEAD_FLASH_SCALE = 2;

/** A prime, so that similar beats end up with very different numbers of up to four digits. */
export const NUMBER_LIMIT = 9973;
export const NUMBER_DIGITS = 4;
export const HASH_FACTOR = 31;

/** The poster as an image, in pixels: 20 by 27 cm on paper at 300 dots per inch. */
export const IMAGE_WIDTH = 2400;
export const IMAGE_HEIGHT = 3200;
export const IMAGE_MARGIN = 160;
/** Where the drawing starts, below the name. */
export const ART_TOP = 700;
/** Each half of the beat. */
export const ROW_HEIGHT = 1000;
/** The line of the lead. */
export const IMAGE_LINE = 11;

export const IMAGE_FONT = '"Jost Variable", Futura, sans-serif';
export const LARGEST_NAME = 400;
export const NAME_SIZE_STEP = 10;
/** What all the lines of the name can take. */
export const NAME_HEIGHT = 470;
export const NAME_LEADING = 0.95;
/** Between letters, for each pixel of their size. */
export const NAME_TRACKING = -0.045;
export const NUMBER_SIZE = 110;
export const NUMBER_TRACKING = -0.02;
export const WORDMARK_SIZE = 130;
