import { NOTE_COUNT, STEP_COUNT } from "@/pattern/constants";
import type { KitId, MelodyTrackId, ScaleId, TrackId } from "@/pattern/types";
import type { Section } from "@/store/types";
import type { Half, TrackShapeArt } from "./types";

export const TRACK_LABELS: Readonly<Record<TrackId | MelodyTrackId, string>> = {
  kick: "Kick",
  snare: "Snare",
  clap: "Clap",
  closedHat: "Closed hat",
  openHat: "Open hat",
  lowTom: "Low tom",
  bass: "Bass",
  lead: "Lead",
};

export const SECTIONS = ["drums", "bass", "lead"] as const satisfies readonly Section[];

export const SECTION_LABELS: Readonly<Record<Section, string>> = {
  drums: "Drums",
  bass: TRACK_LABELS.bass,
  lead: TRACK_LABELS.lead,
};

/** The panel that all the tabs control, because only one section is shown at a time. */
export const SECTION_PANEL_ID = "section-panel";

export const KIT_LABELS: Readonly<Record<KitId, string>> = {
  classic: "Classic",
  funk: "Funk",
  lofi: "Lo-fi",
};

export const SCALE_LABELS: Readonly<Record<ScaleId, string>> = {
  minor: "Minor",
  major: "Major",
  japanese: "Japanese",
};

export const PLAY_ICON = "M3 1l12 7-12 7z";
export const STOP_ICON = "M2 2h12v12H2z";

/** Coarse enough for the arrow keys to make a difference that can be heard. */
export const SWING_INCREMENT = 0.05;

export const VOLUME_PERCENT = 100;

/** The steps of each beat. */
export const BEATS = [
  [0, 1, 2, 3],
  [4, 5, 6, 7],
  [8, 9, 10, 11],
  [12, 13, 14, 15],
] as const;

export const LAST_STEP = STEP_COUNT - 1;

export const HALF_LABELS: Readonly<Record<Half, string>> = {
  first: "Steps 1 to 8",
  second: "Steps 9 to 16",
};

export const SECOND_HALF_START = STEP_COUNT / 2;

/** From high to low, as in written music. */
export const NOTE_ROWS = Array.from({ length: NOTE_COUNT }, (_, row) => NOTE_COUNT - 1 - row);

/** From C, where the octaves of written notes begin. */
export const PITCH_NAMES = [
  "C",
  "C♯",
  "D",
  "D♯",
  "E",
  "F",
  "F♯",
  "G",
  "G♯",
  "A",
  "A♯",
  "B",
] as const;

/** Semitones from C up to A, the root of every scale. */
export const ROOT_OFFSET = 9;

/** Octave of the lowest note of each track. */
export const ROOT_OCTAVES: Readonly<Record<MelodyTrackId, number>> = { bass: 1, lead: 3 };

export const NOTE_COLORS: Readonly<Record<MelodyTrackId, string>> = {
  bass: "bg-ink-b",
  lead: "bg-content",
};

/** Each instrument has its own shape, so tracks never differ only by color. */
export const TRACK_SHAPES: Readonly<Record<TrackId, TrackShapeArt>> = {
  kick: { path: "M2 16a14 14 0 1 1 28 0a14 14 0 0 1-28 0z", ink: "fill-ink-a" },
  snare: { path: "M10 1h12v30h-12z", ink: "fill-ink-b" },
  clap: { path: "M2 15a14 14 0 0 1 28 0zM2 31a14 14 0 0 1 28 0z", ink: "fill-ink-b" },
  closedHat: { path: "M12 1h8v8h-8zM12 12h8v8h-8zM12 23h8v8h-8z", ink: "fill-ink-a" },
  openHat: {
    path: "M2 16a14 14 0 1 1 28 0a14 14 0 0 1-28 0zM8 16a8 8 0 1 0 16 0a8 8 0 0 0-16 0z",
    ink: "fill-ink-a",
  },
  lowTom: { path: "M1 24a15 15 0 0 1 30 0z", ink: "fill-ink-b" },
};
