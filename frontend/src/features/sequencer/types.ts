import type { KeyboardEvent } from "react";
import type { MelodyTrackId } from "@/pattern/pattern";

/** What is edited at a time. The drums share one grid, and each melody track has its own. */
export type Section = "drums" | MelodyTrackId;

/** The steps that narrow screens show at a time in the note grid. */
export type Half = "first" | "second";

export interface GridCell {
  /** Counted from the top. */
  row: number;
  step: number;
}

/** What a cell needs to take part in the navigation. */
export interface CellProps {
  id: string;
  tabIndex: number;
  onFocus: () => void;
  onKeyDown: (event: KeyboardEvent) => void;
}

export interface GridNavigation {
  /** The last cell that was used. */
  tabStop: GridCell;
  setTabStop: (cell: GridCell) => void;
  getCellProps: (cell: GridCell) => CellProps;
}

export interface NoteName {
  /** Such as "C♯". */
  pitch: string;
  /** Tells apart the notes of the grid with the same pitch, such as "C♯2" and "C♯3". */
  full: string;
}

export interface TrackShapeArt {
  /** SVG path in a square of 32 units. */
  path: string;
  ink: string;
}
