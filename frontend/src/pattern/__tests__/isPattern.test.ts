import { expect, test } from "vitest";
import { createExamplePattern } from "@/pattern/example";
import { isPattern } from "@/pattern/isPattern";

const example = createExamplePattern();
const { kick, ...tracksWithoutKick } = example.tracks;

const withKick = (changes: object) => ({
  ...example,
  tracks: { ...example.tracks, kick: { ...kick, ...changes } },
});

const withBass = (changes: object) => ({
  ...example,
  melody: { ...example.melody, bass: { ...example.melody.bass, ...changes } },
});

const createNotes = (note: unknown) => Array.from({ length: 16 }, () => note);

test("accepts a pattern that was saved as JSON", () => {
  expect(isPattern(JSON.parse(JSON.stringify(example)))).toBe(true);
});

test.each([0, 7, null])("accepts the note %s", (note) => {
  expect(isPattern(withBass({ notes: createNotes(note) }))).toBe(true);
});

test.each<[string, unknown]>([
  ["nothing", null],
  ["text", "pattern"],
  ["an empty object", {}],
  ["another version", { ...example, version: 3 }],
  ["a tempo out of range", { ...example, tempo: 1000 }],
  ["a tempo with decimals", { ...example, tempo: 99.5 }],
  ["a tempo that is text", { ...example, tempo: "100" }],
  ["a swing out of range", { ...example, swing: 1.5 }],
  ["an unknown scale", { ...example, scale: "blues" }],
  ["an unknown kit", { ...example, kit: "jazz" }],
  ["no tracks", { ...example, tracks: null }],
  ["a missing track", { ...example, tracks: tracksWithoutKick }],
  ["too few steps", withKick({ steps: [true] })],
  ["steps that are not on or off", withKick({ steps: Array.from({ length: 16 }, () => 1) })],
  ["a volume out of range", withKick({ volume: 2 })],
  ["a mute that is not on or off", withKick({ muted: "no" })],
  ["no melody", { ...example, melody: undefined }],
  ["a missing melody track", { ...example, melody: { lead: example.melody.lead } }],
  ["too few notes", withBass({ notes: [0] })],
  ["a note above the grid", withBass({ notes: createNotes(8) })],
  ["a note below the grid", withBass({ notes: createNotes(-1) })],
  ["a note between two rows", withBass({ notes: createNotes(1.5) })],
  ["a melody volume out of range", withBass({ volume: -1 })],
])("rejects %s", (_, value) => {
  expect(isPattern(value)).toBe(false);
});
