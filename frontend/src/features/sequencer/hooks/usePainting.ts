import { type MouseEvent, type PointerEvent, useRef } from "react";
import type { GridCell, GridPainting, Painter, Point } from "@/features/sequencer/types";
import { getPath } from "@/features/sequencer/utils/path";

/** A press that may become a drag. */
interface Stroke {
  /** The last step that it went over. */
  cell: GridCell;
  point: Point;
  /** What it does to the steps, once it has reached a second one. */
  isFilling?: boolean;
}

const PRIMARY_BUTTON = 1;

/** The step that an element belongs to, from the attributes of its button. */
const getCell = (element: Element | null): GridCell | undefined => {
  const { row, step } = element?.closest<HTMLElement>("[data-step]")?.dataset ?? {};
  return row && step ? { row: Number(row), step: Number(step) } : undefined;
};

/**
 * Dragging over the steps of a grid gives them all the state of the first one. A press that stays on its step
 * is left to the button.
 */
export const usePainting = ({ isOn, toggle, paint }: Painter): GridPainting => {
  const strokeRef = useRef<Stroke>(undefined);
  const hasPainted = useRef(false);

  const reach = (stroke: Stroke, cell: GridCell) => {
    if (cell.row === stroke.cell.row && cell.step === stroke.cell.step) return;

    if (stroke.isFilling === undefined) {
      stroke.isFilling = !isOn(stroke.cell);
      toggle(stroke.cell);
      hasPainted.current = true;
    }
    stroke.cell = cell;
    paint(cell, stroke.isFilling);
  };

  const finish = () => {
    strokeRef.current = undefined;
  };

  return {
    onPointerDown: ({ target, isPrimary, clientX, clientY }: PointerEvent) => {
      hasPainted.current = false;
      const cell = target instanceof Element && getCell(target);
      // A second finger ends the drag of the first one, because it is zooming.
      strokeRef.current =
        cell && isPrimary ? { cell, point: { x: clientX, y: clientY } } : undefined;
    },
    onPointerMove: ({ buttons, clientX, clientY }: PointerEvent) => {
      const stroke = strokeRef.current;
      if (!stroke) return;
      // Another button, or it was released outside of the grid, which does not hear about it.
      if (buttons !== PRIMARY_BUTTON) {
        finish();
        return;
      }

      const point = { x: clientX, y: clientY };
      getPath(stroke.point, point).forEach(({ x, y }) => {
        // By position, because the events of a finger all go to the step where it started.
        const cell = getCell(document.elementFromPoint(x, y));
        if (cell) reach(stroke, cell);
      });
      stroke.point = point;
    },
    onPointerUp: finish,
    onPointerCancel: finish,
    onClickCapture: (event: MouseEvent) => {
      // Ending a drag where it started is also a click for the browser. One from the keyboard has no count.
      if (hasPainted.current && event.detail > 0) event.stopPropagation();
    },
  };
};
