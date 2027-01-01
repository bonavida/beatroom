import { beforeEach, expect, test, vi } from "vitest";
import { startRecording } from "@/audio/recording/recording";

const track = { stop: vi.fn<() => void>() };
const stream = { getTracks: () => [track] } as unknown as MediaStream;
const context = { close: vi.fn<() => Promise<void>>() };
const getUserMedia = vi.fn<MediaDevices["getUserMedia"]>();
let recorders: FakeRecorder[] = [];

class FakeRecorder extends EventTarget {
  state = "inactive";
  mimeType = "audio/webm";
  constructor() {
    super();
    recorders.push(this);
  }
  start = () => {
    this.state = "recording";
  };
  stop = () => {
    this.state = "inactive";
    this.dispatchEvent(Object.assign(new Event("dataavailable"), { data: new Blob(["door"]) }));
    this.dispatchEvent(new Event("stop"));
  };
}

beforeEach(() => {
  recorders = [];
  track.stop.mockReset();
  context.close.mockReset();
  getUserMedia.mockReset().mockResolvedValue(stream);
  vi.stubGlobal("navigator", { mediaDevices: { getUserMedia } });
  vi.stubGlobal("MediaRecorder", FakeRecorder);
  vi.stubGlobal(
    "AudioContext",
    class {
      close = context.close;
      resume = async () => {};
      createMediaStreamSource = () => ({ connect: () => {} });
      createAnalyser = () => ({
        getFloatTimeDomainData: (samples: Float32Array) => samples.set([0.1, -0.4]),
      });
    },
  );
});

const isClosed = () => track.stop.mock.calls.length > 0 && context.close.mock.calls.length > 0;

test("records until it is stopped, and then closes the microphone", async () => {
  const recording = await startRecording(new AbortController().signal);
  expect(recording.getLevel()).toBeCloseTo(0.4);
  expect(track.stop).not.toHaveBeenCalled();
  recording.stop();
  recording.stop();

  const audio = await recording.finished;
  expect([audio.size, audio.type]).toEqual([4, "audio/webm"]);
  expect(isClosed()).toBe(true);
});

test("asks for the sound as it is, without what is meant for voices", async () => {
  await startRecording(new AbortController().signal);

  expect(getUserMedia).toHaveBeenCalledExactlyOnceWith({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  });
});

test("closes the microphone when it is given up while recording", async () => {
  const controller = new AbortController();
  await startRecording(controller.signal);
  controller.abort();

  expect(isClosed()).toBe(true);
});

test("does not open the microphone when it is given up before the person answers", async () => {
  const controller = new AbortController();
  const recording = startRecording(controller.signal);
  controller.abort();

  await expect(recording).rejects.toMatchObject({ name: "AbortError" });
  expect(track.stop).toHaveBeenCalled();
  expect(recorders).toHaveLength(0);
});

test("closes the microphone when recording cannot start", async () => {
  vi.stubGlobal(
    "MediaRecorder",
    class {
      state = "inactive";
      constructor() {
        throw new DOMException("No format", "NotSupportedError");
      }
    },
  );

  await expect(startRecording(new AbortController().signal)).rejects.toThrow("No format");
  expect(isClosed()).toBe(true);
});

test("says when the browser cannot record", async () => {
  vi.stubGlobal("navigator", {});

  await expect(startRecording(new AbortController().signal)).rejects.toMatchObject({
    name: "NotSupportedError",
  });
});
