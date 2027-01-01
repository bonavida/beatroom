import { expect, test } from "vitest";
import { createCut, moveEnd, moveStart, moveView } from "@/features/sounds/utils/cut";

const LONG = 20;

test("keeps two seconds from the chosen moment, and shows a little before it", () => {
  expect(createCut(LONG, 5)).toEqual({ start: 5, end: 7, view: 4.5 });
});

test.each([
  ["is at the beginning", LONG, 0.1, { start: 0.1, end: 2.1, view: 0 }],
  ["is near the end", LONG, 19, { start: 19, end: 20, view: 16 }],
  ["is in a short sound", 1, 0.25, { start: 0.25, end: 1, view: 0 }],
])("fits inside the audio when the moment %s", (_, total, start, cut) => {
  expect(createCut(total, start)).toEqual(cut);
});

test("moving an end leaves the other where it is", () => {
  const cut = { start: 5, end: 7, view: 4.5 };
  expect(moveStart(cut, LONG, 5.5)).toEqual({ ...cut, start: 5.5 });
  expect(moveEnd(cut, LONG, 6)).toEqual({ ...cut, end: 6 });
});

test("an end pulls the other when there would be more than two seconds", () => {
  const cut = { start: 5, end: 7, view: 4.5 };
  expect(moveStart(cut, LONG, 4.5)).toEqual({ ...cut, start: 4.5, end: 6.5 });
  expect(moveEnd(cut, LONG, 8)).toEqual({ ...cut, start: 6, end: 8 });
});

test("an end pushes the other when they would touch", () => {
  const cut = { start: 5, end: 6, view: 4.5 };
  expect(moveStart(cut, LONG, 7)).toEqual({ ...cut, start: 7, end: 7.1 });
  expect(moveEnd(cut, LONG, 4.7).start).toBeCloseTo(4.6);
});

test("neither end leaves what is on screen", () => {
  const cut = { start: 5, end: 7, view: 4.5 };
  const atTheEnd = moveStart(cut, LONG, 30);
  expect(atTheEnd.start).toBeCloseTo(8.4);
  expect(atTheEnd.end).toBe(8.5);
  const atTheBeginning = moveEnd(cut, LONG, 0);
  expect(atTheBeginning.start).toBe(4.5);
  expect(atTheBeginning.end).toBeCloseTo(4.6);
});

test("a sound shorter than the minimum is kept whole", () => {
  const cut = createCut(0.05, 0);
  expect(moveStart(cut, 0.05, 0.03)).toEqual(cut);
  expect(moveEnd(cut, 0.05, 0.03)).toEqual(cut);
});

test("moving along the audio takes the chosen part with it", () => {
  const cut = { start: 5, end: 7, view: 4.5 };
  expect(moveView(cut, LONG, 10)).toEqual({ start: 10.5, end: 12.5, view: 10 });
  expect(moveView(cut, LONG, 99)).toEqual({ start: 16.5, end: 18.5, view: 16 });
});
