import { describe, expect, test } from "vitest";
import { getHertz, getNotes } from "@/audio/playback/notes";
import { createPattern } from "@/pattern/createPattern";
import { setMuted, setScale, setVolume, toggleNote } from "@/pattern/editPattern";
import type { MelodyTrackId, ScaleId } from "@/pattern/types";

describe("getHertz", () => {
  test.each<[string, MelodyTrackId, ScaleId, number, number]>([
    ["A1", "bass", "minor", 0, 55],
    ["C2", "bass", "minor", 1, 65.41],
    ["A2", "bass", "minor", 5, 110],
    ["A3", "lead", "minor", 0, 220],
    ["C♯4", "lead", "major", 2, 277.18],
    ["F4", "lead", "japanese", 4, 349.23],
    ["A4", "lead", "japanese", 5, 440],
  ])("gives %s its standard frequency", (_, trackId, scale, note, hertz) => {
    expect(getHertz(trackId, scale, note)).toBeCloseTo(hertz, 2);
  });
});

describe("getNotes", () => {
  const pattern = toggleNote(toggleNote(createPattern(), "bass", 4, 0), "lead", 4, 5);

  test("plays the notes of the step, at the volume of their track", () => {
    expect(getNotes(setVolume(pattern, "bass", 0.3), 4)).toEqual([
      { trackId: "bass", hertz: 55, strength: 0.3 },
      { trackId: "lead", hertz: 440, strength: 0.8 },
    ]);
    expect(getNotes(pattern, 5)).toEqual([]);
  });

  test("changing the scale changes the pitch", () => {
    const higher = toggleNote(createPattern(), "lead", 0, 1);
    const [minor] = getNotes(higher, 0);
    const [major] = getNotes(setScale(higher, "major"), 0);

    expect(minor?.hertz).toBeCloseTo(261.63, 2);
    expect(major?.hertz).toBeCloseTo(246.94, 2);
  });

  test("leaves out muted and silent tracks", () => {
    expect(getNotes(setMuted(setVolume(pattern, "bass", 0), "lead", true), 4)).toEqual([]);
  });
});
