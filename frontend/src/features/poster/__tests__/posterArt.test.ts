import { describe, expect, test } from "vitest";
import {
  getBassBars,
  getDrumShapes,
  getLeadDots,
  getPosterNumber,
  POSTER_HEIGHT,
} from "@/features/poster/posterArt";
import { createExamplePattern } from "@/pattern/example";
import {
  createPattern,
  type Pattern,
  setKit,
  setMuted,
  setScale,
  setSwing,
  setTempo,
  setVolume,
  toggleNote,
  toggleStep,
} from "@/pattern/pattern";
import { SCALE_IDS } from "@/pattern/scales";

describe("getDrumShapes", () => {
  test("prints one shape for each step that is on", () => {
    const pattern = toggleStep(toggleStep(createPattern(), "kick", 0), "snare", 4);
    const shapes = getDrumShapes(pattern);

    expect(shapes.map(({ trackId, step }) => [trackId, step])).toEqual([
      ["kick", 0],
      ["snare", 4],
    ]);
  });

  test("leaves out tracks that cannot be heard", () => {
    const pattern = toggleStep(toggleStep(createPattern(), "kick", 0), "snare", 4);

    expect(getDrumShapes(setVolume(setMuted(pattern, "kick", true), "snare", 0))).toEqual([]);
  });

  test("prints louder tracks larger", () => {
    const pattern = toggleStep(createPattern(), "kick", 0);
    const [quiet] = getDrumShapes(setVolume(pattern, "kick", 0.2));
    const [loud] = getDrumShapes(setVolume(pattern, "kick", 1));

    expect(loud?.scale).toBeGreaterThan(quiet?.scale ?? Infinity);
  });
});

describe("the melody", () => {
  const withNotes = toggleNote(toggleNote(createPattern(), "bass", 0, 0), "bass", 3, 4);
  const pattern = toggleNote(toggleNote(withNotes, "lead", 4, 1), "lead", 6, 7);

  test("prints one bar for each bass note and one dot for each lead note", () => {
    expect(getBassBars(pattern).map(({ step }) => step)).toEqual([0, 3]);
    expect(getLeadDots(pattern).map(({ step }) => step)).toEqual([4, 6]);
  });

  test("places higher notes higher, and follows the scale", () => {
    const [low, high] = getLeadDots(pattern);
    const [lowInMajor] = getLeadDots(setScale(pattern, "major"));

    expect(high?.y).toBeLessThan(low?.y ?? 0);
    // The second note of the major scale is lower than that of the minor one.
    expect(lowInMajor?.y).toBeGreaterThan(low?.y ?? Infinity);
  });

  test("prints louder tracks larger", () => {
    const quiet = setVolume(setVolume(pattern, "bass", 0.2), "lead", 0.2);

    expect(getBassBars(pattern)[0]?.height).toBeGreaterThan(getBassBars(quiet)[0]?.height ?? 0);
    expect(getLeadDots(pattern)[0]?.scale).toBeGreaterThan(getLeadDots(quiet)[0]?.scale ?? 0);
  });

  test("leaves out tracks that cannot be heard", () => {
    const silent = setVolume(setMuted(pattern, "bass", true), "lead", 0);

    expect(getBassBars(silent)).toEqual([]);
    expect(getLeadDots(silent)).toEqual([]);
  });

  test.each(SCALE_IDS)("fits on the poster with every note of the %s scale", (scale) => {
    const loud = setVolume(setVolume(setScale(pattern, scale), "bass", 1), "lead", 1);
    const highest = toggleNote(toggleNote(loud, "bass", 0, 7), "lead", 0, 7);

    [...getBassBars(highest), ...getBassBars(loud)].forEach(({ y, height }) => {
      expect(y).toBeGreaterThan(0);
      expect(y + height).toBeLessThan(POSTER_HEIGHT);
    });
    getLeadDots(highest).forEach(({ y }) => expect(y).toBeGreaterThan(0));
  });
});

describe("getPosterNumber", () => {
  const example = createExamplePattern();

  test("has four digits, and does not depend on the order of the keys", () => {
    const reordered: Pattern = {
      tracks: {
        ...Object.fromEntries(Object.entries(example.tracks).toReversed()),
        ...example.tracks,
      },
      melody: { lead: example.melody.lead, bass: example.melody.bass },
      scale: example.scale,
      kit: example.kit,
      swing: example.swing,
      tempo: example.tempo,
      version: example.version,
    };

    expect(getPosterNumber(example)).toMatch(/^\d{4}$/);
    expect(getPosterNumber(reordered)).toBe(getPosterNumber(example));
  });

  test.each([
    ["a step", toggleStep(example, "kick", 1)],
    ["the tempo", setTempo(example, 101)],
    ["the swing", setSwing(example, 0.5)],
    ["the kit", setKit(example, "lofi")],
    ["the scale", setScale(example, "major")],
    ["a note", toggleNote(example, "lead", 0, 0)],
    ["a volume", setVolume(example, "clap", 0.5)],
    ["a mute", setMuted(example, "clap", true)],
  ])("changes with %s", (_, changed) => {
    expect(getPosterNumber(changed)).not.toBe(getPosterNumber(example));
  });
});
