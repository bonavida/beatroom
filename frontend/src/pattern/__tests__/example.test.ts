import { expect, test } from "vitest";
import { MELODY_TRACK_IDS, STEP_COUNT, TRACK_IDS } from "@/pattern/constants";
import { createExamplePattern } from "@/pattern/example";
import { isPattern } from "@/pattern/isPattern";

test.each(TRACK_IDS)("the example beat uses the %s track", (trackId) => {
  const { steps } = createExamplePattern().tracks[trackId];

  expect(steps).toHaveLength(STEP_COUNT);
  expect(steps).toContain(true);
});

test.each(MELODY_TRACK_IDS)("the example beat has a melody for the %s", (trackId) => {
  const { notes } = createExamplePattern().melody[trackId];

  expect(notes).toHaveLength(STEP_COUNT);
  expect(notes.filter((note) => note !== null).length).toBeGreaterThan(1);
});

test("the example beat is a pattern that can be saved", () => {
  expect(isPattern(createExamplePattern())).toBe(true);
});

test("the example kick plays a tresillo", () => {
  const { steps } = createExamplePattern().tracks.kick;

  expect(steps.flatMap((isOn, step) => (isOn ? [step] : []))).toEqual([0, 3, 6, 8, 11, 14]);
});
