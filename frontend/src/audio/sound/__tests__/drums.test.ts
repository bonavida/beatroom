import { expect, test, vi } from "vitest";
import { FUNK_KIT } from "@/audio/kits/funk";
import { createDrums } from "@/audio/sound/drums";
import type { TrackId } from "@/pattern/types";

const createParam = () => ({
  value: 0,
  setValueAtTime: vi.fn<AudioParam["setValueAtTime"]>(),
  setTargetAtTime: vi.fn<AudioParam["setTargetAtTime"]>(),
  exponentialRampToValueAtTime: vi.fn<AudioParam["exponentialRampToValueAtTime"]>(),
});

class FakeNode extends EventTarget {
  buffer?: AudioBuffer;
  gain = createParam();
  frequency = createParam();
  outputs: FakeNode[] = [];
  start = vi.fn<(time: number) => void>();
  stop = vi.fn<(time: number) => void>();

  connect(output: FakeNode) {
    this.outputs.push(output);
    return output;
  }
}

/** jsdom has no audio. How it sounds is measured in a browser, and this only checks what is played. */
const setUp = () => {
  const sources: FakeNode[] = [];
  const createSource = () => {
    const source = new FakeNode();
    sources.push(source);
    return source;
  };
  const context = {
    currentTime: 0,
    createGain: () => new FakeNode(),
    createBiquadFilter: () => new FakeNode(),
    createBufferSource: createSource,
    createOscillator: createSource,
  };
  const noise = {} as AudioBuffer;
  const drums = createDrums(
    context as unknown as BaseAudioContext,
    noise,
    new FakeNode() as unknown as AudioNode,
  );

  return {
    context,
    drums,
    sources,
    play: (trackId: TrackId, time: number, sound?: AudioBuffer) =>
      drums.play({ kit: FUNK_KIT, trackId, sound, strength: 0.5, time }),
    /** When each sound of these was cut. */
    getCuts: (sound: AudioBuffer) =>
      sources
        .filter(({ buffer }) => buffer === sound)
        .map(({ outputs }) => outputs[0]?.gain.setTargetAtTime.mock.calls[0]?.[1]),
  };
};

const createSound = () => ({}) as AudioBuffer;

test("plays the sound of a track instead of the one of its kit", () => {
  const { play, sources } = setUp();
  const door = createSound();
  play("kick", 1, door);

  expect(sources.map(({ buffer }) => buffer)).toEqual([door]);
  expect(sources[0]?.start).toHaveBeenCalledExactlyOnceWith(1);
  expect(sources[0]?.outputs[0]?.gain.setValueAtTime).toHaveBeenCalledWith(0.5, 1);
});

test("plays the kit without one", () => {
  const { play, sources } = setUp();
  play("kick", 1);

  expect(sources).toHaveLength(FUNK_KIT.sounds.kick.length);
});

test("a sound is cut by the next hit of its track, also if it is from the kit", () => {
  const { play, getCuts } = setUp();
  const [door, glass] = [createSound(), createSound()];
  play("kick", 1, door);
  play("snare", 1.5, glass);
  play("kick", 2, door);
  play("kick", 3);

  expect(getCuts(door)).toEqual([2, 3]);
  expect(getCuts(glass)).toEqual([undefined]);
});

test("closing the hats cuts the open one, whatever they sound like", () => {
  const { play, getCuts } = setUp();
  const [door, glass] = [createSound(), createSound()];
  play("openHat", 1, door);
  play("closedHat", 2, glass);
  play("openHat", 3);

  expect(getCuts(door)).toEqual([2]);
  expect(getCuts(glass)).toEqual([undefined]);
});

test("stopping ends the sounds that have not ended yet", () => {
  const { play, drums, sources, context } = setUp();
  play("kick", 1, createSound());
  play("snare", 9, createSound());
  play("clap", 9, createSound());
  sources[0]?.dispatchEvent(new Event("ended"));
  context.currentTime = 8;
  drums.stop();

  expect(sources.map(({ stop }) => stop.mock.calls.length)).toEqual([0, 1, 1]);
  expect(sources[1]?.stop.mock.calls[0]?.[0]).toBeLessThan(9);
});
