import { createMemoryHistory } from "@tanstack/react-router";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { App } from "@/App";
import type { startRecording } from "@/audio/recording/recording";
import type { AudioEngine } from "@/audio/types";
import { useBeatStore } from "@/store/beatStore";
import { createProjectOf, startFakeApi } from "@/test/fakeApi";

const start = vi.hoisted(() => vi.fn<typeof startRecording>());
const engine = vi.hoisted(() => ({
  start: vi.fn<AudioEngine["start"]>(),
  stop: vi.fn<AudioEngine["stop"]>(),
  getCurrentStep: vi.fn<AudioEngine["getCurrentStep"]>(),
}));
/** How loud what the microphone hears is. */
const heard = vi.hoisted(() => ({ level: 0.5 }));

vi.mock("@/audio/engine", () => ({ createAudioEngine: () => engine }));
vi.mock("@/audio/recording/recording", () => ({ startRecording: start }));
vi.mock("@/audio/sound/decodeSound", () => ({
  decodeSound: async () => ({
    numberOfChannels: 1,
    getChannelData: () => new Float32Array(44_100).fill(heard.level),
  }),
}));

const createRecording = () => {
  const microphone = new EventTarget();
  const finished = new Promise<Blob>((resolve) => {
    microphone.addEventListener("stop", () => resolve(new Blob(["door"])));
  });
  return {
    getLevel: () => heard.level,
    stop: vi.fn<() => void>(() => void microphone.dispatchEvent(new Event("stop"))),
    finished,
  };
};
const fail = (name: string) => start.mockRejectedValueOnce(new DOMException("", name));

const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const getStatus = () => within(screen.getByRole("dialog")).getByRole("status");
const openRecorder = async () => {
  startFakeApi({ username: "ana", projects: [createProjectOf("1", "Night bus")] });
  render(<App history={createMemoryHistory({ initialEntries: ["/beats/1"] })} />);
  fireEvent.click(await screen.findByRole("button", { name: "Snare, sound: the kit" }));
  fireEvent.click(await screen.findByRole("button", { name: "Record" }));
};

beforeEach(() => {
  localStorage.clear();
  vi.resetAllMocks();
  heard.level = 0.5;
  useBeatStore.setState(useBeatStore.getInitialState(), true);
  vi.stubGlobal("scrollTo", vi.fn());
});

test("records, and goes on to cut it", async () => {
  const recording = createRecording();
  start.mockResolvedValue(recording);
  await openRecorder();
  expect(screen.getByRole("heading", { name: "Record a sound" })).toHaveFocus();
  expect(getStatus()).toHaveTextContent("Allow the microphone");

  fireEvent.click(await screen.findByRole("button", { name: "Stop" }));

  expect(await screen.findByRole("heading", { name: "Cut it" })).toBeVisible();
  expect(screen.getByRole("textbox", { name: "Name" })).toHaveValue("");
});

test("says that it is recording, and stops on its own after ten seconds", async () => {
  const recording = createRecording();
  start.mockResolvedValue(recording);
  await openRecorder();
  await screen.findByRole("button", { name: "Stop" });
  expect(getStatus()).toHaveTextContent("Recording.");
  expect(recording.stop).not.toHaveBeenCalled();

  const now = performance.now();
  vi.spyOn(performance, "now").mockReturnValue(now + 10_000);
  expect(await screen.findByRole("heading", { name: "Cut it" })).toBeVisible();
  expect(recording.stop).toHaveBeenCalled();
});

test("stops the beat, because the microphone would hear it", async () => {
  start.mockResolvedValue(createRecording());
  useBeatStore.setState({ isPlaying: true });
  await openRecorder();

  expect(engine.stop).toHaveBeenCalled();
  expect(useBeatStore.getState().isPlaying).toBe(false);
});

test("gives up the recording when it is canceled", async () => {
  start.mockResolvedValue(createRecording());
  await openRecorder();
  await screen.findByRole("button", { name: "Stop" });
  const signals = start.mock.calls.map(([signal]) => signal);
  expect(signals.at(-1)?.aborted).toBe(false);
  press("Cancel");

  expect(signals.every(({ aborted }) => aborted)).toBe(true);
  expect(await screen.findByRole("button", { name: "Record" })).toBeVisible();
});

test.each([
  ["NotAllowedError", /not letting this page use the microphone/],
  ["NotFoundError", /There is no microphone/],
  ["NotReadableError", /Another program is using the microphone/],
  ["NotSupportedError", /This browser cannot record/],
  ["AbortError", /It could not be recorded/],
])("explains a %s, and lets them try again", async (name, message) => {
  fail(name);
  start.mockResolvedValue(createRecording());
  await openRecorder();
  expect(await screen.findByText(message)).toBeVisible();
  press("Try again");

  expect(await screen.findByRole("button", { name: "Stop" })).toBeVisible();
});

test("explains when nothing was heard", async () => {
  heard.level = 0;
  const recording = createRecording();
  start.mockResolvedValue(recording);
  await openRecorder();
  await screen.findByRole("button", { name: "Stop" });
  act(() => recording.stop());

  expect(await screen.findByText(/Nothing was heard/)).toBeVisible();
});
