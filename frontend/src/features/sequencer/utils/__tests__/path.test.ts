import { expect, test } from "vitest";
import { getPath } from "@/features/sequencer/utils/path";

test("goes through points close enough not to jump over a step, and ends where the pointer is", () => {
  const path = getPath({ x: 0, y: 0 }, { x: 300, y: 400 });
  const points = [{ x: 0, y: 0 }, ...path];
  const distances = path.map(({ x, y }, index) =>
    Math.hypot(x - (points[index]?.x ?? 0), y - (points[index]?.y ?? 0)),
  );

  expect(Math.max(...distances)).toBeLessThanOrEqual(8.001);
  expect(path.at(-1)).toEqual({ x: 300, y: 400 });
});

test("is empty when the pointer has not moved", () => {
  expect(getPath({ x: 5, y: 5 }, { x: 5, y: 5 })).toEqual([]);
});
