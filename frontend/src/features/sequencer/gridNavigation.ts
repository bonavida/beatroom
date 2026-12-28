import { STEP_COUNT } from "@/pattern/pattern";

export interface GridCell {
  /** Counted from the top. */
  row: number;
  step: number;
}

const LAST_STEP = STEP_COUNT - 1;

/** Without limits: a cell may end up outside the grid. */
const MOVES = new Map<string, (cell: GridCell) => GridCell>([
  ["ArrowUp", ({ row, step }) => ({ row: row - 1, step })],
  ["ArrowDown", ({ row, step }) => ({ row: row + 1, step })],
  ["ArrowLeft", ({ row, step }) => ({ row, step: step - 1 })],
  ["ArrowRight", ({ row, step }) => ({ row, step: step + 1 })],
  ["Home", ({ row }) => ({ row, step: 0 })],
  ["End", ({ row }) => ({ row, step: LAST_STEP })],
]);

const clamp = (value: number, max: number) => Math.min(max, Math.max(0, value));

/** Where a key leads from a cell, staying inside the grid. Nothing if the key does not move. */
export const getNextCell = (
  key: string,
  cell: GridCell,
  rowCount: number,
): GridCell | undefined => {
  const next = MOVES.get(key)?.(cell);
  return next && { row: clamp(next.row, rowCount - 1), step: clamp(next.step, LAST_STEP) };
};
