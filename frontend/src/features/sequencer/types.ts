import type { DOMAttributes, KeyboardEvent } from "react";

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

/** How a grid changes its steps during a drag. */
export interface Painter {
  isOn: (cell: GridCell) => boolean;
  /** The same as pressing it. */
  toggle: (cell: GridCell) => void;
  paint: (cell: GridCell, isFilling: boolean) => void;
}

/** What goes on the element around the steps. */
export type GridPainting = Pick<
  DOMAttributes<HTMLElement>,
  "onPointerDown" | "onPointerMove" | "onPointerUp" | "onPointerCancel" | "onClickCapture"
>;

/** On the screen, in pixels. */
export interface Point {
  x: number;
  y: number;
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
