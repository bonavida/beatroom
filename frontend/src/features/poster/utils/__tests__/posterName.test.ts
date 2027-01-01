import { expect, test } from "vitest";
import { fitName } from "@/features/poster/utils/posterName";

/** Every letter is half as wide as it is tall. */
const space = {
  width: 2000,
  height: 480,
  getWidth: (text: string, size: number) => text.length * size * 0.5,
};

test("a short name takes one line at the largest size", () => {
  expect(fitName("Night bus", space)).toEqual({ lines: ["Night bus"], size: 400 });
});

test("a long name gets smaller and uses the lines that there is room for", () => {
  const { lines, size } = fitName("The last night bus to the old town", space);

  expect(size).toBeLessThan(400);
  expect(lines.length).toBeGreaterThan(1);
  expect(lines.join(" ")).toBe("The last night bus to the old town");
  expect(lines.length * size * 0.95).toBeLessThanOrEqual(space.height);
  expect(Math.max(...lines.map((line) => space.getWidth(line, size)))).toBeLessThanOrEqual(2000);
});

test("a word that is too long gets smaller instead of being cut", () => {
  const { lines, size } = fitName("W".repeat(60), space);

  expect(lines).toEqual(["W".repeat(60)]);
  expect(space.getWidth("W".repeat(60), size)).toBeLessThanOrEqual(2000);
});

test("always ends, even where nothing fits", () => {
  expect(fitName("Night bus", { ...space, width: 0 }).size).toBe(10);
});
