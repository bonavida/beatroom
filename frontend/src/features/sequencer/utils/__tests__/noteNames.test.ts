import { expect, test } from "vitest";
import { getNoteName } from "@/features/sequencer/utils/noteNames";
import type { MelodyTrackId } from "@/pattern/pattern";
import type { ScaleId } from "@/pattern/scales";

test.each<[MelodyTrackId, ScaleId, number, string]>([
  ["bass", "minor", 0, "A1"],
  ["bass", "minor", 1, "C2"],
  ["bass", "minor", 7, "D3"],
  ["bass", "major", 1, "B1"],
  ["lead", "major", 2, "C♯4"],
  ["lead", "japanese", 4, "F4"],
  ["lead", "japanese", 5, "A4"],
])("on the %s, in the %s scale, row %i is %s", (trackId, scale, note, name) => {
  expect(getNoteName(trackId, scale, note).full).toBe(name);
});
