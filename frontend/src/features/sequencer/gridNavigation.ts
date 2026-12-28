import { STEP_COUNT, TRACK_IDS, type TrackId } from "@/pattern/pattern";

export interface GridCell {
  trackId: TrackId;
  step: number;
}

const LAST_STEP = STEP_COUNT - 1;

const moveTrack = ({ trackId, step }: GridCell, offset: number): GridCell => ({
  trackId: TRACK_IDS[TRACK_IDS.indexOf(trackId) + offset] ?? trackId,
  step,
});

const moveStep = ({ trackId, step }: GridCell, offset: number): GridCell => ({
  trackId,
  step: Math.min(LAST_STEP, Math.max(0, step + offset)),
});

const MOVES = new Map<string, (cell: GridCell) => GridCell>([
  ["ArrowUp", (cell) => moveTrack(cell, -1)],
  ["ArrowDown", (cell) => moveTrack(cell, 1)],
  ["ArrowLeft", (cell) => moveStep(cell, -1)],
  ["ArrowRight", (cell) => moveStep(cell, 1)],
  ["Home", (cell) => ({ ...cell, step: 0 })],
  ["End", (cell) => ({ ...cell, step: LAST_STEP })],
]);

/** Where a key leads from a cell, staying inside the grid. Nothing if the key does not move. */
export const getNextCell = (key: string, cell: GridCell): GridCell | undefined =>
  MOVES.get(key)?.(cell);
