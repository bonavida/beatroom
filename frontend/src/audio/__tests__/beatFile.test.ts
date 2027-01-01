import { beforeEach, expect, test, vi } from "vitest";
import { createBeatFile, getFileSeconds } from "@/audio/beatFile";
import type { Drums, Output } from "@/audio/types";
import { createPattern } from "@/pattern/createPattern";
import { setMuted, setStep, setTempo } from "@/pattern/editPattern";

const play = vi.hoisted(() => vi.fn<Drums["play"]>());
const setPlaying = vi.hoisted(() => vi.fn<Output["setPlaying"]>());

// jsdom has no audio. This checks what is played and written, and not how it sounds.
vi.mock("@/audio/sound/drums", () => ({
  createDrums: () => ({ play }),
  createNoise: () => undefined,
}));
vi.mock("@/audio/sound/voices", () => ({ createVoices: () => ({}) }));
vi.mock("@/audio/sound/output", () => ({ createOutput: () => ({ setKit: () => {}, setPlaying }) }));

const door = {} as AudioBuffer;
const pattern = setTempo(setStep(createPattern(), "kick", 4, true), 120);

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal(
    "OfflineAudioContext",
    class {
      length: number;
      constructor(_channels: number, length: number) {
        this.length = length;
      }
      // Something that never ends, as the hiss of the tape.
      startRendering = async () => ({
        getChannelData: () => new Float32Array(this.length).fill(0.5),
      });
    },
  );
});

test("plays the beat 8 times, with the sounds that are ready", async () => {
  await createBeatFile(pattern, (trackId) => (trackId === "kick" ? door : undefined));

  expect(play.mock.calls.map(([{ time }]) => time)).toEqual(
    Array.from({ length: 8 }, (_, round) => round * 2 + 0.5),
  );
  expect(
    play.mock.calls.every(([{ trackId, sound }]) => trackId === "kick" && sound === door),
  ).toBe(true);
  expect(setPlaying).toHaveBeenCalledExactlyOnceWith(true);
});

test("where the browser can pause, hands over each round shortly before it starts", async () => {
  const suspend = vi.fn<OfflineAudioContext["suspend"]>().mockResolvedValue();
  const resume = vi.fn<OfflineAudioContext["resume"]>().mockResolvedValue();
  Object.assign(OfflineAudioContext.prototype, { suspend, resume });
  await createBeatFile(pattern, () => undefined);

  const starts = [2, 4, 6, 8, 10, 12, 14];
  expect(suspend.mock.calls.map(([time]) => time)).toEqual(starts.map((start) => start - 0.1));
  expect(resume).toHaveBeenCalledTimes(7);
  expect(play.mock.calls.map(([{ time }]) => time)).toEqual(
    [0, ...starts].map((start) => start + 0.5),
  );
});

test("leaves out the tracks that are muted", async () => {
  await createBeatFile(setMuted(pattern, "kick", true), () => undefined);

  expect(play).not.toHaveBeenCalled();
});

test("gives the last notes time to end, and fades out to silence", async () => {
  const file = await createBeatFile(pattern, () => undefined);
  const samples = new Int16Array((await file.arrayBuffer()).slice(44));

  expect(file.type).toBe("audio/wav");
  expect(getFileSeconds(pattern)).toBe(18);
  expect(samples).toHaveLength(18 * 44_100);
  const getSample = (second: number) => samples[second * 44_100];
  expect([getSample(0), getSample(17), getSample(17.75), samples.at(-1)]).toEqual([
    16_384,
    16_384,
    expect.closeTo(8192, -1),
    0,
  ]);
});
