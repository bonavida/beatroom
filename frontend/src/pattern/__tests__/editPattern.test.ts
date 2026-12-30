import { describe, expect, test } from "vitest";
import { MAX_TEMPO, MIN_TEMPO } from "@/pattern/constants";
import { createPattern } from "@/pattern/createPattern";
import {
  clearSteps,
  setKit,
  setMuted,
  setNote,
  setScale,
  setStep,
  setSwing,
  setTempo,
  setVolume,
} from "@/pattern/editPattern";
import type { Pattern } from "@/pattern/types";

const getBassNotes = (pattern: Pattern) =>
  pattern.melody.bass.notes.flatMap((note, step) => (note === null ? [] : [[step, note]]));

describe("setStep", () => {
  test("turns on only the given step of the given track", () => {
    const before = createPattern();
    const after = setStep(before, "snare", 4, true);

    expect(after.tracks.snare.steps.flatMap((isOn, step) => (isOn ? [step] : []))).toEqual([4]);
    expect({ ...after.tracks, snare: null }).toEqual({ ...before.tracks, snare: null });
  });

  test("turns the step off again", () => {
    const pattern = createPattern();

    expect(setStep(setStep(pattern, "kick", 0, true), "kick", 0, false)).toEqual(pattern);
  });
});

describe("setNote", () => {
  test("adds a note to only the given step of the given track", () => {
    const before = createPattern();
    const after = setNote(before, "bass", 4, 0);

    expect(getBassNotes(after)).toEqual([[4, 0]]);
    expect(after.melody.lead).toEqual(before.melody.lead);
  });

  test("moves the note of a step, because each step has only one", () => {
    const pattern = setNote(createPattern(), "bass", 4, 0);

    expect(getBassNotes(setNote(pattern, "bass", 4, 7))).toEqual([[4, 7]]);
  });

  test("removes the note", () => {
    const pattern = createPattern();

    expect(setNote(setNote(pattern, "bass", 4, 0), "bass", 4, null)).toEqual(pattern);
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
    const pattern = setNote(createPattern(), "lead", 0, 3);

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
    const pattern = setVolume(setStep(createPattern(), "kick", 0, true), "kick", 0.3);

    expect(setKit(pattern, "lofi")).toEqual({ ...pattern, kit: "lofi" });
  });
});

describe("clearSteps", () => {
  test("silences the drums and the melody, and keeps everything else", () => {
    const tuned = setScale(setSwing(setKit(setTempo(createPattern(), 140), "funk"), 0.5), "major");
    const mixed = setMuted(setMuted(setVolume(tuned, "kick", 0.3), "clap", true), "lead", true);
    const withDrums = setStep(setStep(mixed, "kick", 0, true), "openHat", 14, true);
    const busy = setNote(setNote(withDrums, "bass", 0, 0), "lead", 4, 5);

    expect(clearSteps(busy)).toEqual(mixed);
  });
});
