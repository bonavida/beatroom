import { expect, test } from "vitest";
import {
  cutSamples,
  findLoudestHit,
  getLevels,
  isSilent,
  toSamples,
} from "@/features/sounds/utils/samples";

const RATE = 44_100;

/** Each hit is a level from a second, for a tenth of a second. */
const createAudio = (seconds: number, hits: Record<number, number>, background = 0) => {
  const samples = new Float32Array(seconds * RATE).fill(background);
  Object.entries(hits).forEach(([second, level]) => {
    const start = Math.round(Number(second) * RATE);
    samples.fill(level, start, start + RATE / 10);
  });
  return samples;
};

test("mixes the channels into one", () => {
  const channels = [new Float32Array([1, 0.5, 0]), new Float32Array([0, 0.5, -1])];
  const audio = {
    numberOfChannels: 2,
    getChannelData: (channel: number) => channels[channel],
  } as unknown as AudioBuffer;

  expect([...toSamples(audio)]).toEqual([0.5, 0.5, -0.5]);
});

test("knows how loud each part is, whatever its sign", () => {
  expect(getLevels(new Float32Array([0, 0.25, -0.5, 0, 0, 1]), 3)).toEqual([0.25, 0.5, 1]);
});

test("knows when there is nothing to hear", () => {
  expect(isSilent(createAudio(1, {}, 0.001))).toBe(true);
  expect(isSilent(createAudio(1, { 0.5: 0.1 }))).toBe(false);
});

test.each([
  ["after steps that are not so loud", createAudio(4, { 1: 0.3, 2.5: -0.9 }, 0.01), 2.5],
  ["at once", createAudio(1, { 0: 0.9 }), 0],
  ["with a softer beginning", createAudio(4, { 2.4: 0.2, 2.5: 0.9 }), 2.4],
  ["after a gap too short to be a pause", createAudio(4, { 2.38: 0.2, 2.5: 0.9 }), 2.38],
  ["when a song is only quiet for a moment", createAudio(4, { 1.93: 0, 2.5: 0.9 }, 0.3), 2.5],
  ["in the middle of a song, without a pause", createAudio(4, { 2.5: 0.9 }, 0.3), 2.5],
])("finds where the loudest hit begins: %s", (_, samples, second) => {
  const start = findLoudestHit(samples);

  expect(start).toBeLessThanOrEqual(second);
  expect(start).toBeGreaterThan(second - 0.03);
});

test("the chosen part is as loud as it can be, and ends softly", () => {
  const samples = createAudio(3, { 1: 0.3, 2: 0.6 });
  const part = cutSamples(samples, { start: 1, end: 1.1, view: 0 });

  expect(part).toHaveLength(RATE / 10);
  expect(part[0]).toBeCloseTo(0.9);
  expect(part[part.length - 1]).toBe(0);
  // The original stays, to cut it again.
  expect(samples[RATE]).toBeCloseTo(0.3);
});

test("does not turn silence into noise", () => {
  const part = cutSamples(createAudio(1, {}, 0.0001), { start: 0, end: 1, view: 0 });
  expect(Math.max(...part)).toBeLessThan(0.05);
});
