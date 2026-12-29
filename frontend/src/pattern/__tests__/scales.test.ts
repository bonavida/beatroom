import { expect, test } from "vitest";
import { NOTE_COUNT } from "@/pattern/constants";
import { getSemitones } from "@/pattern/scales";
import type { ScaleId } from "@/pattern/types";

test.each<[ScaleId, number[]]>([
  ["minor", [0, 3, 5, 7, 10, 12, 15, 17]],
  ["major", [0, 2, 4, 7, 9, 12, 14, 16]],
  ["japanese", [0, 2, 3, 7, 8, 12, 14, 15]],
])("the rows of the %s scale go up and continue into the next octave", (scale, expected) => {
  const rows = Array.from({ length: NOTE_COUNT }, (_, note) => getSemitones(scale, note));

  expect(rows).toEqual(expected);
});
