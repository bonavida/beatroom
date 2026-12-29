import { describe, expect, test } from "vitest";
import { getPosterNumber } from "@/features/poster/utils/posterNumber";
import {
  setKit,
  setMuted,
  setScale,
  setSwing,
  setTempo,
  setVolume,
  toggleNote,
  toggleStep,
} from "@/pattern/editPattern";
import { createExamplePattern } from "@/pattern/example";
import type { Pattern } from "@/pattern/types";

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
