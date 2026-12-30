import { expect, test } from "vitest";
import { getHits } from "@/audio/playback/hits";
import { createPattern } from "@/pattern/createPattern";
import { setKit, setMuted, setStep, setVolume } from "@/pattern/editPattern";
import type { Pattern } from "@/pattern/types";

const turnOn = (pattern: Pattern, step: number) =>
  setStep(setStep(pattern, "kick", step, true), "closedHat", step, true);

test("plays the tracks that are on at the step, at their volume", () => {
  const pattern = setVolume(setVolume(turnOn(createPattern(), 4), "kick", 1), "closedHat", 0.3);

  expect(getHits(pattern, 4)).toEqual([
    { trackId: "kick", strength: 1 },
    { trackId: "closedHat", strength: 0.3 },
  ]);
  expect(getHits(pattern, 5)).toEqual([]);
});

test("leaves out muted and silent tracks", () => {
  const pattern = turnOn(createPattern(), 0);

  expect(getHits(setMuted(setVolume(pattern, "kick", 0), "closedHat", true), 0)).toEqual([]);
});

test("the lo-fi kit plays some steps softer than others", () => {
  const pattern = setKit(setVolume(turnOn(turnOn(createPattern(), 0), 1), "kick", 1), "lofi");

  expect(getHits(pattern, 0)[0]?.strength).toBe(1);
  expect(getHits(pattern, 1)[0]?.strength).toBeLessThan(1);
});
