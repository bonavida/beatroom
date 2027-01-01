import { expect, test } from "vitest";
import { getTimeline } from "@/audio/playback/timing";

/** At 120 BPM a step lasts an eighth of a second. */
const TEMPO = 120;

test("repeats the steps one after another, without a gap between rounds", () => {
  const timeline = getTimeline({ tempo: TEMPO, swing: 0 }, 2);

  expect(timeline).toHaveLength(32);
  expect(timeline.slice(15, 18)).toEqual([
    { step: 15, time: 1.875 },
    { step: 0, time: 2 },
    { step: 1, time: 2.125 },
  ]);
});

test("swing makes the second step of each pair late, and leaves the first one in place", () => {
  const straight = getTimeline({ tempo: TEMPO, swing: 0 }, 2);
  const swung = getTimeline({ tempo: TEMPO, swing: 1 }, 2);
  const lateness = swung.map(({ time }, index) => time - (straight[index]?.time ?? 0));

  expect(lateness.every((seconds, index) => (index % 2 ? seconds > 0.01 : seconds === 0))).toBe(
    true,
  );
});
