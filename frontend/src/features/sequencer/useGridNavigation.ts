import { type KeyboardEvent, useId, useState } from "react";
import { flushSync } from "react-dom";
import { getNextCell, type GridCell } from "./gridNavigation";

/** What a cell needs to take part in the navigation. */
export interface CellProps {
  id: string;
  tabIndex: number;
  onFocus: () => void;
  onKeyDown: (event: KeyboardEvent) => void;
}

interface GridNavigation {
  /** The last cell that was used. */
  tabStop: GridCell;
  setTabStop: (cell: GridCell) => void;
  getCellProps: (cell: GridCell) => CellProps;
}

/**
 * Makes a grid a single stop of the Tab key, at the last cell that was used. Arrow keys do the rest, as in
 * a spreadsheet.
 */
export const useGridNavigation = (rowCount: number): GridNavigation => {
  const gridId = useId();
  const [tabStop, setTabStop] = useState<GridCell>({ row: 0, step: 0 });

  const getCellId = ({ row, step }: GridCell) => `${gridId}-${row}-${step}`;

  const handleKeyDown = (event: KeyboardEvent, cell: GridCell) => {
    // With a modifier, these keys belong to the browser. Alt and left arrow goes back, for example.
    if (event.altKey || event.ctrlKey || event.metaKey) return;

    const nextCell = getNextCell(event.key, cell, rowCount);
    if (!nextCell) return;

    event.preventDefault();
    // The next cell may be in the half that is hidden on a phone. It has to be on screen to take the focus.
    flushSync(() => setTabStop(nextCell));
    document.getElementById(getCellId(nextCell))?.focus();
  };

  return {
    tabStop,
    setTabStop,
    getCellProps: (cell) => ({
      id: getCellId(cell),
      tabIndex: cell.row === tabStop.row && cell.step === tabStop.step ? 0 : -1,
      onFocus: () => setTabStop(cell),
      onKeyDown: (event) => handleKeyDown(event, cell),
    }),
  };
};
