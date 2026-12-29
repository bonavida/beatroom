import { expect, test } from "vitest";
import { createPattern } from "@/pattern/createPattern";
import { isPattern } from "@/pattern/isPattern";
import { upgradePattern } from "@/pattern/upgradePattern";

const createTrack = (steps: string, volume = 0.8, muted = false) => ({
  steps: [...steps].map((character) => character === "x"),
  volume,
  muted,
});

/** Saved by `v0.1.0` in a browser. */
const VERSION_1 = {
  version: 1,
  tempo: 127,
  kit: "lofi",
  tracks: {
    kick: createTrack("---x--x-x--x--x-"),
    snare: createTrack("-x--x-------x---", 0.35),
    clap: createTrack("------------x---", 0.8, true),
    closedHat: createTrack("x-x-x-x-x-x-x---"),
    openHat: createTrack("--------------x-"),
    lowTom: createTrack("---------------x"),
  },
};

test("a pattern from v0.1.0 keeps its beat, with no melody and no swing", () => {
  const upgraded = upgradePattern(VERSION_1);

  expect(isPattern(upgraded)).toBe(true);
  expect(upgraded).toEqual({
    ...VERSION_1,
    version: 2,
    swing: 0,
    scale: "minor",
    melody: createPattern().melody,
  });
});

test("a damaged pattern from v0.1.0 is still not a pattern", () => {
  expect(isPattern(upgradePattern({ ...VERSION_1, tempo: "fast" }))).toBe(false);
});

test.each([
  ["the current version", createPattern()],
  ["nothing", null],
  ["text", "pattern"],
])("leaves %s as it is", (_, value) => {
  expect(upgradePattern(value)).toBe(value);
});
