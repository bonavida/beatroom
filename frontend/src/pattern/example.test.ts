import { expect, test } from "vitest";
import { createExamplePattern } from "./example";
import { STEP_COUNT, TRACK_IDS } from "./pattern";

test("the example beat uses every track", () => {
  const { tracks } = createExamplePattern();

  for (const trackId of TRACK_IDS) {
    expect(tracks[trackId].steps).toHaveLength(STEP_COUNT);
    expect(tracks[trackId].steps).toContain(true);
  }
});

test("the example kick plays a tresillo", () => {
  const { steps } = createExamplePattern().tracks.kick;

  expect(steps.flatMap((on, step) => (on ? [step] : []))).toEqual([0, 3, 6, 8, 11, 14]);
});
