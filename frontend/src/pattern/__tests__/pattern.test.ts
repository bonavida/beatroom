import { describe, expect, test } from "vitest";
import {
  clearSteps,
  createPattern,
  MAX_TEMPO,
  MIN_TEMPO,
  type Pattern,
  setKit,
  setMuted,
  setScale,
  setSwing,
  setTempo,
  setVolume,
  STEP_COUNT,
  toggleNote,
  toggleStep,
  TRACK_IDS,
} from "@/pattern/pattern";

const getBassNotes = (pattern: Pattern) =>
  pattern.melody.bass.notes.flatMap((note, step) => (note === null ? [] : [[step, note]]));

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

describe("toggleNote", () => {
  test("adds a note to only the given step of the given track", () => {
    const before = createPattern();
    const after = toggleNote(before, "bass", 4, 0);

    expect(getBassNotes(after)).toEqual([[4, 0]]);
    expect(after.melody.lead).toEqual(before.melody.lead);
  });

  test("moves the note of a step, because each step has only one", () => {
    const pattern = toggleNote(createPattern(), "bass", 4, 0);

    expect(getBassNotes(toggleNote(pattern, "bass", 4, 7))).toEqual([[4, 7]]);
  });

  test("removes the note when it is chosen again", () => {
    const pattern = createPattern();

    expect(toggleNote(toggleNote(pattern, "bass", 4, 0), "bass", 4, 0)).toEqual(pattern);
  });
});

describe("setSwing", () => {
  test.each([
    [0.5, 0.5],
    [-0.1, 0],
    [1.1, 1],
  ])("turns %d into %d", (swing, expected) => {
    expect(setSwing(createPattern(), swing).swing).toBe(expected);
  });
});

describe("setScale", () => {
  test("changes the scale and keeps the notes in their rows", () => {
    const pattern = toggleNote(createPattern(), "lead", 0, 3);

    expect(setScale(pattern, "major")).toEqual({ ...pattern, scale: "major" });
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

  test("also works for a melody track", () => {
    const { tracks, melody } = setVolume(createPattern(), "bass", 0.3);

    expect(melody.bass.volume).toBe(0.3);
    expect(tracks).toEqual(createPattern().tracks);
  });
});

describe("setKit", () => {
  test("changes the kit and keeps the steps and the mix", () => {
    const pattern = setVolume(toggleStep(createPattern(), "kick", 0), "kick", 0.3);

    expect(setKit(pattern, "lofi")).toEqual({ ...pattern, kit: "lofi" });
  });
});

describe("clearSteps", () => {
  test("silences the drums and the melody, and keeps everything else", () => {
    const tuned = setScale(setSwing(setKit(setTempo(createPattern(), 140), "funk"), 0.5), "major");
    const mixed = setMuted(setMuted(setVolume(tuned, "kick", 0.3), "clap", true), "lead", true);
    const withDrums = toggleStep(toggleStep(mixed, "kick", 0), "openHat", 14);
    const busy = toggleNote(toggleNote(withDrums, "bass", 0, 0), "lead", 4, 5);

    expect(clearSteps(busy)).toEqual(mixed);
  });
});
