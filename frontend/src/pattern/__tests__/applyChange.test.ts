import { expect, test } from "vitest";
import { applyChange } from "@/pattern/applyChange";
import type { Pattern, PatternChange } from "@/pattern/types";
import { examplePattern, replaceValues } from "@/test/patternCases";
// oxlint-disable-next-line no-restricted-imports -- the alias does not reach the backend
import cases from "../../../../backend/tests/projects/change_cases.json";

interface ChangeCase {
  readonly name: string;
  readonly changes: readonly PatternChange[];
  readonly expected: Parameters<typeof replaceValues>[0];
}

// The import only knows that these are texts and numbers.
const validCases = cases.valid as ChangeCase[];

const applyChanges = (pattern: Pattern, changes: readonly PatternChange[]) =>
  changes.reduce(applyChange, pattern);

// The API is tested with the same cases, so both sides end up with the same pattern.
test.each(validCases)("applies $name, like the API", ({ changes, expected }) => {
  expect(applyChanges(examplePattern, changes)).toEqual(replaceValues(expected));
});

test.each(validCases)("applies $name twice with the same result", ({ changes }) => {
  const pattern = applyChanges(examplePattern, changes);

  expect(applyChanges(pattern, changes.slice(-1))).toEqual(pattern);
});

test.each(validCases)("leaves the original as it was after $name", ({ changes }) => {
  applyChanges(examplePattern, changes);

  expect(examplePattern).toEqual(replaceValues([]));
});
