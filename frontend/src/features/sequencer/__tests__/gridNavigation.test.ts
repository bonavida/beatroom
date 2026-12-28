import { expect, test } from "vitest";
import { getNextCell, type GridCell } from "@/features/sequencer/gridNavigation";

const snare5: GridCell = { trackId: "snare", step: 4 };
const firstCell: GridCell = { trackId: "kick", step: 0 };
const lastCell: GridCell = { trackId: "lowTom", step: 15 };

test.each<[string, GridCell, GridCell]>([
  ["ArrowUp", snare5, { trackId: "kick", step: 4 }],
  ["ArrowDown", snare5, { trackId: "clap", step: 4 }],
  ["ArrowLeft", snare5, { trackId: "snare", step: 3 }],
  ["ArrowRight", snare5, { trackId: "snare", step: 5 }],
  ["Home", snare5, { trackId: "snare", step: 0 }],
  ["End", snare5, { trackId: "snare", step: 15 }],
  ["ArrowUp", firstCell, firstCell],
  ["ArrowLeft", firstCell, firstCell],
  ["ArrowDown", lastCell, lastCell],
  ["ArrowRight", lastCell, lastCell],
])("%s from %o leads to %o", (key, from, to) => {
  expect(getNextCell(key, from)).toEqual(to);
});

test("other keys do not move", () => {
  expect(getNextCell("Enter", snare5)).toBeUndefined();
});
