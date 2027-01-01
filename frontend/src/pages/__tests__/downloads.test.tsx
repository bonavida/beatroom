import { createMemoryHistory } from "@tanstack/react-router";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { App } from "@/App";
import { createBeatFile } from "@/audio/beatFile";
import type { AudioEngine } from "@/audio/types";
import { createPosterImage } from "@/features/poster/utils/posterImage";
import { useBeatStore } from "@/store/beatStore";
import { createProjectOf, startFakeApi } from "@/test/fakeApi";
import { saveFile } from "@/utils/saveFile";

vi.mock("@/audio/engine", () => ({
  createAudioEngine: () => ({ stop: vi.fn<AudioEngine["stop"]>() }),
}));
/** jsdom does not draw, play or download. Each one is tested on its own. */
vi.mock(import("@/audio/beatFile"), async (importOriginal) => ({
  ...(await importOriginal()),
  createBeatFile: vi.fn<typeof createBeatFile>(),
}));
vi.mock("@/features/poster/utils/posterImage", () => ({
  createPosterImage: vi.fn<typeof createPosterImage>(),
}));
vi.mock("@/utils/saveFile", () => ({ saveFile: vi.fn<typeof saveFile>() }));

const image = new Blob(["png"]);

beforeEach(() => {
  localStorage.clear();
  vi.resetAllMocks();
  useBeatStore.setState(useBeatStore.getInitialState(), true);
  vi.stubGlobal("scrollTo", vi.fn());
  URL.createObjectURL = () => "blob:poster";
  URL.revokeObjectURL = vi.fn<typeof URL.revokeObjectURL>();
  vi.mocked(createPosterImage).mockResolvedValue(image);
});

const openDownloads = async (path: string) => {
  render(<App history={createMemoryHistory({ initialEntries: [path] })} />);
  fireEvent.click(await screen.findByRole("button", { name: "Download" }));
  return within(screen.getByRole("dialog", { name: "Take it with you" }));
};

test.each([
  ["the owner", "/beats/1", "Night bus.png"],
  ["someone who only listens", "/shared/token-1", "Night bus.png"],
  ["a visitor whose beat has no name", "/", "Beat 8271.png"],
])("%s downloads the poster", async (_, path, fileName) => {
  startFakeApi({
    username: "ana",
    projects: [{ ...createProjectOf("1", "Night bus"), shareToken: "token-1" }],
  });
  const dialog = await openDownloads(path);
  fireEvent.click(dialog.getByRole("button", { name: "Download poster" }));

  await waitFor(() => expect(saveFile).toHaveBeenCalledExactlyOnceWith(image, fileName));
});

test("downloads the sound with the ones of its tracks, also those that arrive later", async () => {
  const sound = new Blob(["wav"]);
  const door = {} as AudioBuffer;
  vi.mocked(createBeatFile).mockResolvedValue(sound);
  startFakeApi();
  const dialog = await openDownloads("/");
  expect(dialog.getByText("21 seconds, as a WAV file.")).toBeVisible();

  act(() => useBeatStore.getState().setTrackSounds({ snare: door }));
  fireEvent.click(dialog.getByRole("button", { name: "Download sound" }));

  await waitFor(() => expect(saveFile).toHaveBeenCalledExactlyOnceWith(sound, "Beat 8271.wav"));
  const [pattern, getSound] = vi.mocked(createBeatFile).mock.calls[0] ?? [];
  expect(pattern).toBe(useBeatStore.getState().pattern);
  expect([getSound?.("snare"), getSound?.("kick")]).toEqual([door, undefined]);
});

test("shows the poster, and lets go of it when it closes", async () => {
  startFakeApi();
  const dialog = await openDownloads("/");
  expect(await dialog.findByRole("presentation")).toHaveAttribute("src", "blob:poster");

  fireEvent.click(dialog.getByRole("button", { name: "Done" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(URL.revokeObjectURL).toHaveBeenCalledExactlyOnceWith("blob:poster");
});

test("downloads what it shows, even if someone changes the beat meanwhile", async () => {
  startFakeApi();
  const dialog = await openDownloads("/");
  const { pattern } = useBeatStore.getState();
  act(() => useBeatStore.getState().clear());
  fireEvent.click(dialog.getByRole("button", { name: "Download poster" }));

  await waitFor(() => expect(saveFile).toHaveBeenCalledOnce());
  expect(vi.mocked(createPosterImage).mock.calls.every(([drawn]) => drawn === pattern)).toBe(true);
});

test("says that it is working, and does not start twice", async () => {
  startFakeApi();
  const dialog = await openDownloads("/");
  let finish: ((file: Blob) => void) | undefined;
  vi.mocked(createPosterImage).mockReturnValue(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  fireEvent.click(dialog.getByRole("button", { name: "Download poster" }));
  fireEvent.click(dialog.getByRole("button", { name: "Drawing poster" }));
  await act(async () => finish?.(image));

  expect(saveFile).toHaveBeenCalledOnce();
  expect(dialog.getByRole("button", { name: "Download poster" })).toBeVisible();
});

test("explains when it fails, and works the next time", async () => {
  vi.mocked(createPosterImage).mockRejectedValue(new Error("No canvas"));
  startFakeApi();
  const dialog = await openDownloads("/");
  fireEvent.click(dialog.getByRole("button", { name: "Download poster" }));
  expect(await dialog.findByText(/could not be made/)).toBeVisible();

  vi.mocked(createPosterImage).mockResolvedValue(image);
  fireEvent.click(dialog.getByRole("button", { name: "Download poster" }));
  await waitFor(() => expect(saveFile).toHaveBeenCalledOnce());
  expect(dialog.queryByText(/could not be made/)).not.toBeInTheDocument();
});
