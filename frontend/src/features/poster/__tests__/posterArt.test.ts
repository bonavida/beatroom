import { describe, expect, test } from "vitest";
import { getPosterNumber, getPosterShapes } from "@/features/poster/posterArt";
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

describe("getPosterShapes", () => {
  test("prints one shape for each step that is on", () => {
    const pattern = toggleStep(toggleStep(createPattern(), "kick", 0), "snare", 4);
    const shapes = getPosterShapes(pattern);

    expect(shapes.map(({ trackId, step }) => [trackId, step])).toEqual([
      ["kick", 0],
      ["snare", 4],
    ]);
  });

  test("leaves out tracks that cannot be heard", () => {
    const pattern = toggleStep(toggleStep(createPattern(), "kick", 0), "snare", 4);

    expect(getPosterShapes(setVolume(setMuted(pattern, "kick", true), "snare", 0))).toEqual([]);
  });

  test("prints louder tracks larger", () => {
    const pattern = toggleStep(createPattern(), "kick", 0);
    const [quiet] = getPosterShapes(setVolume(pattern, "kick", 0.2));
    const [loud] = getPosterShapes(setVolume(pattern, "kick", 1));

    expect(loud?.scale).toBeGreaterThan(quiet?.scale ?? Infinity);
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
