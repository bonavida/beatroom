import { expect, test, vi } from "vitest";
import { createSoundPlayer } from "@/audio/sound/player";

class FakeSource extends EventTarget {
  buffer?: AudioBuffer;
  connect = vi.fn<() => void>();
  start = vi.fn<() => void>();
  stop = vi.fn<() => void>();
}

const setUp = () => {
  const sources: FakeSource[] = [];
  const Context = vi.fn<() => void>();
  vi.stubGlobal(
    "AudioContext",
    class {
      constructor() {
        Context();
      }
      resume = async () => {};
      createBufferSource = () => {
        const source = new FakeSource();
        sources.push(source);
        return source;
      };
    },
  );
  return { sources, Context, player: createSoundPlayer() };
};

const sound = {} as AudioBuffer;

test("plays one sound at a time, with the same context", () => {
  const { player, sources, Context } = setUp();
  player.play(sound, () => {});
  player.play(sound, () => {});

  expect(sources.map(({ stop }) => stop.mock.calls.length)).toEqual([1, 0]);
  expect(Context).toHaveBeenCalledOnce();
});

test("tells when a sound ends, but not when it is stopped", () => {
  const { player, sources } = setUp();
  const onEnd = vi.fn<() => void>();
  player.play(sound, onEnd);
  player.stop();
  sources[0]?.dispatchEvent(new Event("ended"));
  expect(onEnd).not.toHaveBeenCalled();

  player.play(sound, onEnd);
  sources[1]?.dispatchEvent(new Event("ended"));
  expect(onEnd).toHaveBeenCalledOnce();
});
