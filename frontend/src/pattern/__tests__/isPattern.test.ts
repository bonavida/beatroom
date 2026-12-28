import { expect, test } from "vitest";
import { createExamplePattern } from "@/pattern/example";
import { isPattern } from "@/pattern/isPattern";

const example = createExamplePattern();
const { kick, ...tracksWithoutKick } = example.tracks;

const withKick = (changes: object) => ({
  ...example,
  tracks: { ...example.tracks, kick: { ...kick, ...changes } },
});

test("accepts a pattern that was saved as JSON", () => {
  expect(isPattern(JSON.parse(JSON.stringify(example)))).toBe(true);
});

test.each<[string, unknown]>([
  ["nothing", null],
  ["text", "pattern"],
  ["an empty object", {}],
  ["another version", { ...example, version: 2 }],
  ["a tempo out of range", { ...example, tempo: 1000 }],
  ["a tempo with decimals", { ...example, tempo: 99.5 }],
  ["a tempo that is text", { ...example, tempo: "100" }],
  ["an unknown kit", { ...example, kit: "jazz" }],
  ["no tracks", { ...example, tracks: null }],
  ["a missing track", { ...example, tracks: tracksWithoutKick }],
  ["too few steps", withKick({ steps: [true] })],
  ["steps that are not on or off", withKick({ steps: Array.from({ length: 16 }, () => 1) })],
  ["a volume out of range", withKick({ volume: 2 })],
  ["a mute that is not on or off", withKick({ muted: "no" })],
])("rejects %s", (_, value) => {
  expect(isPattern(value)).toBe(false);
});
