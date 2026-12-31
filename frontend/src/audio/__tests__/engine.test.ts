import { beforeEach, expect, test, vi } from "vitest";
import { createAudioEngine } from "@/audio/engine";
import type { Drums } from "@/audio/types";
import { createPattern } from "@/pattern/createPattern";
import { setStep } from "@/pattern/editPattern";
import type { TrackId } from "@/pattern/types";

const drums = vi.hoisted(() => ({
  play: vi.fn<Drums["play"]>(),
  stop: vi.fn<Drums["stop"]>(),
}));

// jsdom has no audio. This checks what the engine asks for, not how it sounds.
vi.mock("@/audio/sound/drums", () => ({ createDrums: () => drums, createNoise: () => undefined }));
vi.mock("@/audio/sound/voices", () => ({ createVoices: () => ({}) }));
vi.mock("@/audio/sound/output", () => ({
  createOutput: () => ({ setKit: () => {}, setOpen: () => {}, setPlaying: () => {} }),
}));
vi.mock("@/audio/playback/workerTimer", () => ({
  createWorkerTimer: () => ({ start: () => {}, stop: () => {} }),
}));

const door = {} as AudioBuffer;

const createEngine = () => {
  const sounds: Partial<Record<TrackId, AudioBuffer>> = {};
  const pattern = setStep(setStep(createPattern(), "kick", 0, true), "snare", 0, true);
  const engine = createAudioEngine({
    getPattern: () => pattern,
    getSound: (trackId) => sounds[trackId],
  });
  return { engine, sounds };
};

const getPlayed = () => drums.play.mock.calls.map(([{ trackId, sound }]) => [trackId, sound]);

beforeEach(() => {
  drums.play.mockClear();
  drums.stop.mockClear();
  vi.stubGlobal(
    "AudioContext",
    class {
      currentTime = 0;
      resume = async () => {};
    },
  );
});

test("plays the sounds that are ready, and the kit in the other tracks", () => {
  const { engine, sounds } = createEngine();
  sounds.kick = door;
  engine.start();

  expect(getPlayed()).toEqual([
    ["kick", door],
    ["snare", undefined],
  ]);
});

test("a preview plays the sound of its track", () => {
  const { engine, sounds } = createEngine();
  sounds.kick = door;
  engine.preview("kick");

  expect(getPlayed()).toEqual([["kick", door]]);
});

test("stopping also ends the sounds that are still being heard", () => {
  const { engine } = createEngine();
  engine.start();
  expect(drums.stop).not.toHaveBeenCalled();
  engine.stop();

  expect(drums.stop).toHaveBeenCalledOnce();
});
