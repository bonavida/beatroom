import { expect, test } from "vitest";
import { getCopyName } from "@/features/projects/utils/projectName";

test.each([
  ["Night bus", "Night bus (copy)"],
  ["a".repeat(60), `${"a".repeat(53)} (copy)`],
  ["🎹".repeat(60), `${"🎹".repeat(53)} (copy)`],
])("names the copy of %s within the limit", (name, copyName) => {
  expect(getCopyName(name)).toBe(copyName);
});
