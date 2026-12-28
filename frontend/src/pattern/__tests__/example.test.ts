import { expect, test } from "vitest";
import { createExamplePattern } from "@/pattern/example";
import { STEP_COUNT, TRACK_IDS } from "@/pattern/pattern";

test.each(TRACK_IDS)("the example beat uses the %s track", (trackId) => {
  const { steps } = createExamplePattern().tracks[trackId];

  expect(steps).toHaveLength(STEP_COUNT);
  expect(steps).toContain(true);
});

test("the example kick plays a tresillo", () => {
  const { steps } = createExamplePattern().tracks.kick;

  expect(steps.flatMap((isOn, step) => (isOn ? [step] : []))).toEqual([0, 3, 6, 8, 11, 14]);
});
