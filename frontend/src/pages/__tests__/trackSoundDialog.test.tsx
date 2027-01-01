import { createMemoryHistory } from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { App } from "@/App";
import type { AudioEngine, SoundPlayer } from "@/audio/types";
import { useBeatStore } from "@/store/beatStore";
import { createProjectOf, startFakeApi } from "@/test/fakeApi";

const RATE = 44_100;

const player = vi.hoisted(() => ({
  play: vi.fn<SoundPlayer["play"]>(),
  stop: vi.fn<SoundPlayer["stop"]>(),
}));

/** jsdom has no audio. The text of a file says how long it lasts, and it is loud from its first half. */
const decode = vi.hoisted(() => (file: ArrayBuffer) => {
  const text = new TextDecoder().decode(file);
  const isSilent = text === "silence";
  const seconds = Number.parseFloat(text) || 1;
  const samples = new Float32Array(seconds * 44_100);
  if (!isSilent) samples.fill(0.5, samples.length / 2);
  return { length: samples.length, numberOfChannels: 1, getChannelData: () => samples };
});

vi.mock("@/audio/engine", () => ({
  createAudioEngine: () => ({ stop: vi.fn<AudioEngine["stop"]>() }),
}));
vi.mock("@/audio/sound/player", () => ({ createSoundPlayer: () => player }));
vi.mock("@/audio/sound/decodeSound", () => ({
  decodeSound: async (file: ArrayBuffer) => {
    if (new TextDecoder().decode(file) === "text") throw new DOMException("", "EncodingError");
    return decode(file);
  },
}));

const createApi = () => ({
  username: "ana",
  projects: [
    { ...createProjectOf("1", "Night bus"), inviteToken: "invite-1" },
    createProjectOf("2", "Third floor"),
  ],
  sounds: [
    { id: "door", name: "Door", projectCount: 2 },
    { id: "glass", name: "Glass", projectCount: 0 },
  ],
});

const openPage = async (path: string) => {
  render(<App history={createMemoryHistory({ initialEntries: [path] })} />);
  await screen.findByRole("region", { name: "Sequencer" });
};
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const getOption = (name: string) => screen.getByRole("radio", { name });
const openSounds = async () => {
  await openPage("/beats/1");
  press("Snare, sound: the kit");
  return screen.findByRole("radio", { name: "Door" });
};
const openFile = (content: string, name = "Front door.m4a") =>
  fireEvent.change(screen.getByLabelText("Audio file"), {
    target: { files: [new File([content], name)] },
  });
const getTimes = () =>
  ["Start", "End"].map((name) =>
    Number(screen.getByRole<HTMLInputElement>("slider", { name }).value),
  );

beforeEach(() => {
  localStorage.clear();
  vi.resetAllMocks();
  useBeatStore.setState(useBeatStore.getInitialState(), true);
  vi.stubGlobal("scrollTo", vi.fn());
  vi.stubGlobal(
    "AudioBuffer",
    class {
      numberOfChannels = 1;
      length: number;
      #samples = new Float32Array();
      constructor({ length }: { length: number }) {
        this.length = length;
      }
      copyToChannel = (samples: Float32Array<ArrayBuffer>) => {
        this.#samples = samples;
      };
      getChannelData = () => this.#samples;
    },
  );
});

test("chooses a sound for a track, and goes back to the kit", async () => {
  const api = startFakeApi(createApi());
  await openSounds();
  expect(getOption("Funk kit")).toBeChecked();

  fireEvent.click(getOption("Door"));
  await waitFor(() => expect(getOption("Door")).toBeChecked());
  await waitFor(() =>
    expect(api.projects[0]?.sounds).toEqual({ snare: { id: "door", name: "Door" } }),
  );
  press("Done");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

  fireEvent.click(await screen.findByRole("button", { name: "Snare, sound: Door" }));
  fireEvent.click(getOption("Funk kit"));
  await waitFor(() => expect(api.projects[0]?.sounds).toEqual({}));
  press("Done");
  expect(await screen.findByRole("button", { name: "Snare, sound: the kit" })).toBeVisible();
});

test("shows the choice without waiting for the room", async () => {
  const api = startFakeApi(createApi());
  await openSounds();
  api.rooms.isDown = true;
  api.rooms.disconnect();
  ["Door", "Funk kit", "Glass"].forEach((name) => {
    fireEvent.click(getOption(name));
    // Before anything else, because otherwise a quick second press could be lost.
    expect(getOption(name)).toBeChecked();
  });

  await waitFor(() => expect(api.projects[0]?.sounds.snare?.id).toBe("glass"));
  expect(getOption("Glass")).toBeChecked();
});

test("says when a choice does not arrive, and shows what the track still plays", async () => {
  startFakeApi({ ...createApi(), failures: { "PUT /api/projects/1/sounds/snare": 500 } });
  await openSounds();
  fireEvent.click(getOption("Door"));

  expect(await screen.findByText(/The sound could not be changed/)).toBeVisible();
  expect(getOption("Funk kit")).toBeChecked();
});

test("plays a sound before choosing it", async () => {
  startFakeApi(createApi());
  await openSounds();
  const listen = screen.getByRole("button", { name: "Listen to Glass" });
  await waitFor(() => expect(listen).toHaveAttribute("aria-disabled", "false"));
  fireEvent.click(listen);
  expect(player.play).toHaveBeenCalledOnce();

  press("Stop Glass");
  expect(player.stop).toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "Listen to Glass" })).toBeVisible();
});

test("cuts a file, hears it, and uses it in the track", async () => {
  const api = startFakeApi(createApi());
  await openSounds();
  openFile("10 seconds");

  expect(await screen.findByRole("heading", { name: "Cut it" })).toHaveFocus();
  const name = screen.getByRole("textbox", { name: "Name" });
  expect(name).toHaveValue("Front door");
  expect(getTimes()[0]).toBeCloseTo(5, 1);
  expect(getTimes()[1]).toBeCloseTo(7, 1);

  fireEvent.change(screen.getByRole("slider", { name: "End" }), { target: { value: "6" } });
  fireEvent.change(screen.getByRole("slider", { name: "Start" }), { target: { value: "5.5" } });
  press("Listen");
  expect(player.play.mock.calls[0]?.[0]).toHaveLength(RATE / 2);

  fireEvent.change(name, { target: { value: " My door " } });
  press("Use as snare");

  expect(await screen.findByRole("radio", { name: "My door" })).toBeChecked();
  await waitFor(() =>
    expect(api.projects[0]?.sounds).toEqual({ snare: { id: "sound-3", name: "My door" } }),
  );
  const routes = api.requests.map(({ route }) => route);
  expect(api.requests.find(({ route }) => route === "POST /api/sounds")?.body).toBe(RATE + 44);
  // It was already here.
  expect(routes).not.toContain("GET /api/sounds/sound-3/audio");
});

test("moving along a long file moves the chosen part, and a short one has nothing to move", async () => {
  startFakeApi(createApi());
  await openSounds();
  openFile("10 seconds");
  const part = await screen.findByRole("slider", { name: "Part of the audio" });
  fireEvent.change(part, { target: { value: "1" } });
  expect(getTimes()[0]).toBeCloseTo(1.5, 1);

  press("Cancel");
  await screen.findByRole("radio", { name: "Door" });
  openFile("1 second");
  await screen.findByRole("heading", { name: "Cut it" });
  expect(screen.queryByRole("slider", { name: "Part of the audio" })).not.toBeInTheDocument();
});

test.each([
  ["is not audio", "text", "This browser cannot read that file."],
  ["is silent", "silence", "Nothing can be heard in that file."],
  ["is too large", "1".repeat(5_000_001), "That file is larger than 5 MB."],
])("explains when a file %s", async (_, content, message) => {
  startFakeApi(createApi());
  await openSounds();
  openFile(content);

  expect(await screen.findByText(new RegExp(message))).toBeVisible();
});

test.each([
  [409, /You have 10 sounds/],
  [507, /There is no room for more sounds/],
  [500, /It could not be saved/],
])("keeps the cut when saving fails with %i", async (status, message) => {
  startFakeApi({ ...createApi(), failures: { "POST /api/sounds": status } });
  await openSounds();
  openFile("1 second");
  await screen.findByRole("heading", { name: "Cut it" });
  press("Use as snare");

  expect(await screen.findByText(message)).toBeVisible();
  expect(screen.getByRole("textbox", { name: "Name" })).toHaveValue("Front door");
});

test("deletes a sound only after saying which beats use it", async () => {
  const api = startFakeApi(createApi());
  await openSounds();
  press("Delete Door");
  const dialog = within(screen.getByRole("dialog", { name: "Delete “Door”?" }));
  expect(dialog.getByText(/2 beats use it/)).toBeVisible();
  press("Keep it");
  expect(api.sounds).toHaveLength(2);

  press("Delete Door");
  press("Delete");
  await waitFor(() =>
    expect(screen.queryByRole("radio", { name: "Door" })).not.toBeInTheDocument(),
  );
  expect(api.sounds.map(({ id }) => id)).toEqual(["glass"]);
  expect(getOption("Funk kit")).toBeChecked();
});

test("deleting the sound of the track leaves it with its kit", async () => {
  const api = startFakeApi(createApi());
  await openSounds();
  fireEvent.click(getOption("Glass"));
  await waitFor(() => expect(api.projects[0]?.sounds.snare?.id).toBe("glass"));
  await waitFor(() => expect(getOption("Glass")).toBeChecked());
  press("Delete Glass");
  press("Delete");

  await waitFor(() => expect(screen.queryByRole("dialog", { name: /Delete/ })).toBeNull());
  expect(getOption("Funk kit")).toBeChecked();
});

test("an account with ten sounds has to delete one before adding another", async () => {
  const sounds = Array.from({ length: 10 }, (_, index) => ({
    id: String(index),
    name: index === 0 ? "Door" : `Sound ${index}`,
    projectCount: 0,
  }));
  startFakeApi({ ...createApi(), sounds });
  await openSounds();

  expect(screen.getByText("10 of 10")).toBeVisible();
  expect(screen.getByText(/Delete one to add another/)).toBeVisible();
  expect(screen.queryByRole("button", { name: "Use a file" })).not.toBeInTheDocument();
});

test("guests see which sound a track has, but cannot choose it", async () => {
  const api = createApi();
  const [project] = api.projects;
  if (project) project.sounds = { snare: { id: "door", name: "Door" } };
  startFakeApi(api);
  await openPage("/join/invite-1");

  expect(screen.getByText("Door")).toBeVisible();
  expect(screen.queryByRole("button", { name: /, sound: / })).not.toBeInTheDocument();
});

test("a track of the draft explains that the beat has to be saved first, and saves it", async () => {
  const api = startFakeApi({ username: "ana" });
  await openPage("/");
  press("Snare, sound: the kit");
  expect(screen.getByRole("dialog", { name: "Snare" })).toBeVisible();
  press("Save the beat");

  await waitFor(() => expect(api.projects).toHaveLength(1));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});
