import type { MelodyTrackId, TrackId } from "@/pattern/types";

export type Ink = "a" | "b";

export interface TrackArt {
  /** SVG path around its own center, so it can grow in place. */
  path: string;
  /** Height of that center on the poster. */
  y: number;
  ink: Ink;
}

export interface MelodyArt {
  /** Height of the lowest note on the poster. */
  lowestY: number;
  /** How much higher each semitone is. */
  semitoneHeight: number;
}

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

/** Where the name of the beat goes on the image. */
export interface NameSpace {
  width: number;
  height: number;
  getWidth: (text: string, size: number) => number;
}

export interface FittedName {
  lines: readonly string[];
  size: number;
}

export interface ImageText {
  text: string;
  size: number;
  weight: number;
  /** Between letters, for each pixel of their size. */
  tracking: number;
}
