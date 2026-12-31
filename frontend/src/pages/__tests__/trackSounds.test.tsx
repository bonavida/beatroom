import { createMemoryHistory } from "@tanstack/react-router";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { App } from "@/App";
import type { AudioEngineOptions } from "@/audio/types";
import { TRACK_IDS } from "@/pattern/constants";
import { useBeatStore } from "@/store/beatStore";
import { createProjectOf, startFakeApi } from "@/test/fakeApi";

const audio = vi.hoisted(() => ({ options: undefined as AudioEngineOptions | undefined }));

vi.mock("@/audio/engine", () => ({
  createAudioEngine: (options: AudioEngineOptions) => {
    audio.options = options;
    return { start: vi.fn<() => void>(), stop: vi.fn<() => void>() };
  },
}));

// Each sound is the address that it came from.
vi.mock("@/audio/sound/decodeSound", () => ({
  decodeSound: async (file: ArrayBuffer) => new TextDecoder().decode(file),
}));

const [door, glass] = [
  { id: "door", name: "Door" },
  { id: "glass", name: "Glass" },
];

const createApi = () => ({
  username: "ana",
  projects: [
    {
      ...createProjectOf("1", "Night bus"),
      sounds: { kick: door, snare: door, clap: glass },
      shareToken: "token-1",
      inviteToken: "invite-1",
    },
  ],
});

const openPage = (path: string) =>
  render(<App history={createMemoryHistory({ initialEntries: [path] })} />);

/** What the engine would play now instead of the kit. */
const getTrackSounds = () =>
  Object.fromEntries(
    TRACK_IDS.map((trackId) => [trackId, audio.options?.getSound(trackId)]).filter(
      ([, sound]) => sound !== undefined,
    ),
  );
const waitForSounds = (sounds: Record<string, string>) =>
  waitFor(() => expect(getTrackSounds()).toEqual(sounds));

beforeEach(() => {
  localStorage.clear();
  useBeatStore.setState(useBeatStore.getInitialState(), true);
  vi.stubGlobal("scrollTo", vi.fn());
});

test.each([
  ["/beats/1", "/api/sounds"],
  ["/shared/token-1", "/api/shared/token-1/sounds"],
  ["/join/invite-1", "/api/invites/invite-1/sounds"],
])("%s asks for each sound once, and only through what gives access", async (path, address) => {
  const api = startFakeApi(createApi());
  openPage(path);

  await waitForSounds({
    kick: `${address}/door/audio`,
    snare: `${address}/door/audio`,
    clap: `${address}/glass/audio`,
  });
  const requests = api.requests
    .map(({ route }) => route)
    .filter((route) => route.endsWith("/audio"));
  expect(requests).toEqual([`GET ${address}/door/audio`, `GET ${address}/glass/audio`]);
});

test("changes with the room, and does not ask again for what it already has", async () => {
  const api = startFakeApi(createApi());
  openPage("/join/invite-1");
  await waitFor(() => expect(getTrackSounds().clap).toBeDefined());
  const count = api.requests.length;

  act(() => api.rooms.sendToAll({ type: "sounds", sounds: {} }));
  await waitForSounds({});
  act(() => api.rooms.sendToAll({ type: "sounds", sounds: { lowTom: glass } }));

  await waitForSounds({ lowTom: "/api/invites/invite-1/sounds/glass/audio" });
  expect(api.requests).toHaveLength(count);
});

test("a sound that does not arrive leaves the others", async () => {
  startFakeApi({ ...createApi(), failures: { "GET /api/sounds/door/audio": 404 } });
  openPage("/beats/1");

  await waitFor(() => expect(getTrackSounds().clap).toBeDefined());
  expect(getTrackSounds().kick).toBeUndefined();
});

test("the draft does not keep the sounds of a beat", async () => {
  startFakeApi(createApi());
  openPage("/shared/token-1");
  await waitFor(() => expect(getTrackSounds().kick).toBeDefined());

  fireEvent.click(screen.getByRole("link", { name: "Make your own" }));

  await screen.findByRole("button", { name: "Save" });
  expect(getTrackSounds()).toEqual({});
});
