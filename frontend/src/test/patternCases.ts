import type { Pattern } from "@/pattern/types";
// oxlint-disable-next-line no-restricted-imports -- the alias does not reach the backend
import cases from "../../../backend/tests/projects/pattern_cases.json";

interface Replacement {
  /** Such as `tracks.kick.volume`. */
  readonly path: string;
  readonly value: unknown;
}

/** The example that the tests of the API use too. The import only knows that it has texts and numbers. */
export const examplePattern = cases.pattern as Pattern;

/** The example with other values in some places. */
export const replaceValues = (replacements: readonly Replacement[]): unknown => {
  const pattern: unknown = structuredClone(examplePattern);
  replacements.forEach(({ path, value }) => {
    const keys = path.split(".");
    const target = keys
      .slice(0, -1)
      .reduce<unknown>((parent, key) => Reflect.get(Object(parent), key), pattern);
    Reflect.set(Object(target), keys.at(-1) ?? "", value);
  });
  return pattern;
};
