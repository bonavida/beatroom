import { expect, test } from "vitest";
import { createExamplePattern } from "@/pattern/example";
import { isPattern } from "@/pattern/isPattern";
import { examplePattern, replaceValues } from "@/test/patternCases";
// oxlint-disable-next-line no-restricted-imports -- the alias does not reach the backend
import cases from "../../../../backend/tests/projects/pattern_cases.json";

const example = createExamplePattern();
const { kick: _kick, ...tracksWithoutKick } = example.tracks;

test("accepts a pattern that was saved as JSON", () => {
  expect(isPattern(JSON.parse(JSON.stringify(example)))).toBe(true);
});

// The API is tested with the same cases, so both sides accept the same patterns.
test("accepts the example that the API accepts", () => {
  expect(isPattern(examplePattern)).toBe(true);
});

test.each(cases.valid)("accepts $name, like the API", ({ path, value }) => {
  expect(isPattern(replaceValues([{ path, value }]))).toBe(true);
});

test.each(cases.invalid)("rejects $name, like the API", ({ path, value }) => {
  expect(isPattern(replaceValues([{ path, value }]))).toBe(false);
});

test.each<[string, unknown]>([
  ["nothing", null],
  ["text", "pattern"],
  ["an empty object", {}],
  ["no tracks", { ...example, tracks: null }],
  ["a track that is not there", { ...example, tracks: tracksWithoutKick }],
  ["a melody track that is not there", { ...example, melody: { lead: example.melody.lead } }],
])("rejects %s", (_, value) => {
  expect(isPattern(value)).toBe(false);
});
