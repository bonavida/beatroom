import type { MelodyTrackId, TrackId } from "@/pattern/pattern";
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
