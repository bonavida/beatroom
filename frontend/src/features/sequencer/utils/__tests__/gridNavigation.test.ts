import { expect, test } from "vitest";
import type { GridCell } from "@/features/sequencer/types";
import { getNextCell } from "@/features/sequencer/utils/gridNavigation";

const ROW_COUNT = 6;
const middleCell: GridCell = { row: 1, step: 4 };
const firstCell: GridCell = { row: 0, step: 0 };
const lastCell: GridCell = { row: 5, step: 15 };

test.each<[string, GridCell, GridCell]>([
  ["ArrowUp", middleCell, { row: 0, step: 4 }],
  ["ArrowDown", middleCell, { row: 2, step: 4 }],
  ["ArrowLeft", middleCell, { row: 1, step: 3 }],
  ["ArrowRight", middleCell, { row: 1, step: 5 }],
  ["Home", middleCell, { row: 1, step: 0 }],
  ["End", middleCell, { row: 1, step: 15 }],
  ["ArrowUp", firstCell, firstCell],
  ["ArrowLeft", firstCell, firstCell],
  ["ArrowDown", lastCell, lastCell],
  ["ArrowRight", lastCell, lastCell],
])("%s from %o leads to %o", (key, from, to) => {
  expect(getNextCell(key, from, ROW_COUNT)).toEqual(to);
});

test("other keys do not move", () => {
  expect(getNextCell("Enter", middleCell, ROW_COUNT)).toBeUndefined();
});
