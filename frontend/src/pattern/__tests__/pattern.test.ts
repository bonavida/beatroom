import { describe, expect, test } from "vitest";
import {
  clearSteps,
  createPattern,
  MAX_TEMPO,
  MIN_TEMPO,
  setKit,
  setMuted,
  setTempo,
  setVolume,
  STEP_COUNT,
  toggleStep,
  TRACK_IDS,
} from "@/pattern/pattern";

describe("createPattern", () => {
  test.each(TRACK_IDS)("gives %s 16 steps, all off", (trackId) => {
    const { steps } = createPattern().tracks[trackId];

    expect(steps).toHaveLength(STEP_COUNT);
    expect(steps).not.toContain(true);
  });
});

describe("toggleStep", () => {
  test("turns on only the given step of the given track", () => {
    const before = createPattern();
    const after = toggleStep(before, "snare", 4);

    expect(after.tracks.snare.steps.flatMap((isOn, step) => (isOn ? [step] : []))).toEqual([4]);
    expect({ ...after.tracks, snare: null }).toEqual({ ...before.tracks, snare: null });
  });

  test("turns the step off again", () => {
    const pattern = createPattern();

    expect(toggleStep(toggleStep(pattern, "kick", 0), "kick", 0)).toEqual(pattern);
  });

  test("leaves the original pattern untouched", () => {
    const pattern = createPattern();
    toggleStep(pattern, "kick", 0);

    expect(pattern).toEqual(createPattern());
  });
});

describe("setTempo", () => {
  test.each([
    [128, 128],
    [99.6, 100],
    [MIN_TEMPO - 1, MIN_TEMPO],
    [MAX_TEMPO + 1, MAX_TEMPO],
  ])("turns %d into %d", (tempo, expected) => {
    expect(setTempo(createPattern(), tempo).tempo).toBe(expected);
  });
});

describe("setVolume", () => {
  test.each([
    [0.5, 0.5],
    [-0.1, 0],
    [1.1, 1],
  ])("turns %d into %d", (volume, expected) => {
    expect(setVolume(createPattern(), "clap", volume).tracks.clap.volume).toBe(expected);
  });
});

describe("setKit", () => {
  test("changes the kit and keeps the steps and the mix", () => {
    const pattern = setVolume(toggleStep(createPattern(), "kick", 0), "kick", 0.3);

    expect(setKit(pattern, "lofi")).toEqual({ ...pattern, kit: "lofi" });
  });
});

describe("clearSteps", () => {
  test("turns every step off and keeps the tempo, the kit and the mix", () => {
    const tuned = setKit(setTempo(createPattern(), 140), "funk");
    const mixed = setMuted(setVolume(tuned, "kick", 0.3), "clap", true);
    const busy = toggleStep(toggleStep(mixed, "kick", 0), "openHat", 14);

    expect(clearSteps(busy)).toEqual(mixed);
  });
});
