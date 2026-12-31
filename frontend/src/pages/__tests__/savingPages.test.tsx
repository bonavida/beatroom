import { createMemoryHistory } from "@tanstack/react-router";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { App } from "@/App";
import { LIMIT_MESSAGE, SAVE_DELAY } from "@/features/projects/constants";
import { LEAVE_QUESTION, SAVE_UNAVAILABLE_MESSAGE } from "@/pages/constants";
import { setTempo } from "@/pattern/editPattern";
import { createExamplePattern } from "@/pattern/example";
import { useBeatStore } from "@/store/beatStore";
import { createProjectOf, startFakeApi } from "@/test/fakeApi";

const SAVE_WAIT = { timeout: 2_000 };

const openPage = async (path: string) => {
  const history = createMemoryHistory({ initialEntries: [path] });
  render(<App history={history} />);
  await screen.findByRole("heading", { level: 1 });
  return history;
};

const getNameField = () => screen.getByRole("textbox", { name: "Name of the beat" });
const typeName = (value: string) => fireEvent.change(getNameField(), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const follow = (name: string) => fireEvent.click(screen.getByRole("link", { name }));
const setTempoTo = (value: number) =>
  fireEvent.change(screen.getByRole("slider", { name: "Tempo" }), { target: { value } });

const fillInAndSend = (button: string) => {
  fireEvent.change(screen.getByLabelText("Username"), { target: { value: "ana" } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: "correct horse" } });
  press(button);
};

const goToBackground = () => {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
};

const chooseOption = (projectName: string, option: string) => {
  press(`Options for ${projectName}`);
  press(option);
};

const getSavedNames = ({ requests }: ReturnType<typeof startFakeApi>) =>
  requests
    .filter(({ route }) => route.startsWith("PATCH"))
    .map(({ body }) => (body as { name: string }).name);

const getBeatNames = () =>
  within(screen.getByRole("main"))
    .getAllByRole("link")
    .map((link) => link.textContent);

const signedIn = () => ({
  username: "ana",
  projects: [createProjectOf("1", "Night bus"), createProjectOf("2", "Third floor")],
});

beforeEach(() => {
  localStorage.clear();
  useBeatStore.setState(useBeatStore.getInitialState(), true);
  vi.stubGlobal("scrollTo", vi.fn());
});

test("saving a draft asks for an account, and then opens the beat with its name", async () => {
  const api = startFakeApi();
  const history = await openPage("/");
  typeName("First light");
  setTempoTo(123);
  press("Save");

  await screen.findByRole("heading", { name: "Keep this beat." });
  fillInAndSend("Create account");

  expect(await screen.findByRole("link", { name: "My beats" })).toBeVisible();
  expect(history.location.pathname).toBe("/beats/new-1");
  expect(getNameField()).toHaveValue("First light");
  expect(screen.getByRole("slider", { name: "Tempo" })).toHaveValue("123");
  expect(api.projects.map(({ name, pattern }) => [name, pattern.tempo])).toEqual([
    ["First light", 123],
  ]);
  await waitFor(() => expect(document.title).toBe("First light - Beatroom"));

  // The draft became that beat, so the home page has a new one.
  follow("beatroom");
  await screen.findByRole("button", { name: "Save" });
  expect(getNameField()).toHaveValue("");
  expect(screen.getByRole("slider", { name: "Tempo" })).toHaveValue("100");
});

test("someone who already has an account can save the draft by signing in", async () => {
  const api = startFakeApi();
  const history = await openPage("/");
  press("Save");
  await screen.findByRole("heading", { name: "Keep this beat." });
  follow("Sign in");
  await screen.findByRole("heading", { name: "Welcome back." });
  fillInAndSend("Sign in");

  await waitFor(() => expect(history.location.pathname).toBe("/beats/new-1"));
  expect(api.projects[0]?.name).toMatch(/^Beat \d{4}$/);
});

test("just signing in opens the wall, and saves nothing", async () => {
  const api = startFakeApi();
  await openPage("/");
  fireEvent.click(await screen.findByRole("link", { name: "Sign in" }));
  await screen.findByRole("heading", { name: "Welcome back." });
  fillInAndSend("Sign in");

  expect(await screen.findByText("The wall is empty.")).toBeVisible();
  expect(api.projects).toEqual([]);
});

test.each([
  ["the API is down", { "GET /api/users/me": 0 }, SAVE_UNAVAILABLE_MESSAGE],
  ["there are too many beats", { "POST /api/projects": 409 }, LIMIT_MESSAGE],
])("keeps the draft and says why when %s", async (_, failures, message) => {
  startFakeApi({ username: "ana", failures });
  await openPage("/");
  typeName("First light");
  press("Save");

  expect(await screen.findByText(message)).toBeVisible();
  expect(getNameField()).toHaveValue("First light");
});

test("says so when the account was created but the beat was not saved", async () => {
  startFakeApi({ failures: { "POST /api/projects": 500 } });
  const history = await openPage("/sign-up");
  fillInAndSend("Create account");

  expect(await screen.findByText(SAVE_UNAVAILABLE_MESSAGE)).toBeVisible();
  expect(history.location.pathname).toBe("/");
});

test("asks to sign in again when the session has ended, and then saves the draft", async () => {
  const api = startFakeApi({ username: "ana" });
  const history = await openPage("/");
  await screen.findByRole("link", { name: "My beats" });
  api.username = null;
  press("Save");

  await screen.findByRole("heading", { name: "Welcome back." });
  fillInAndSend("Sign in");
  await waitFor(() => expect(history.location.pathname).toBe("/beats/new-1"));
});

test("the name of the draft is still there on the next visit", async () => {
  startFakeApi();
  await openPage("/");
  typeName("First light");

  cleanup();
  vi.resetModules();
  const { App: NewApp } = await import("@/App");
  render(<NewApp history={createMemoryHistory({ initialEntries: ["/"] })} />);

  expect(await screen.findByDisplayValue("First light")).toBeVisible();
});

test("saves an open beat on its own, without touching the draft", async () => {
  const api = startFakeApi(signedIn());
  await openPage("/beats/1");
  expect(screen.getByText("Saved")).toBeVisible();

  setTempoTo(140);
  typeName("Last bus\n");
  expect(screen.getByText("Saving")).toBeVisible();

  expect(await screen.findByText("Saved", {}, SAVE_WAIT)).toBeVisible();
  expect(api.projects[0]).toMatchObject({ name: "Last bus", pattern: { tempo: 140 } });
  expect(getSavedNames(api)).toEqual(["Last bus"]);

  follow("beatroom");
  await screen.findByRole("button", { name: "Save" });
  expect(useBeatStore.getState().pattern).toEqual(createExamplePattern());
  expect(localStorage.getItem("beatroom:draft")).toBeNull();
});

test("a beat cannot be left without a name", async () => {
  const api = startFakeApi(signedIn());
  await openPage("/beats/1");

  fireEvent.focus(getNameField());
  typeName(" ");
  goToBackground();
  fireEvent.blur(getNameField());

  expect(getNameField()).toHaveValue("Night bus");
  expect(api.requests.filter(({ route }) => route.startsWith("PATCH"))).toEqual([]);
});

test("leaving saves first what is left, and the wall shows it", async () => {
  const api = startFakeApi(signedIn());
  await openPage("/beats/2");
  typeName("Fourth floor");
  follow("My beats");

  await screen.findByRole("heading", { name: "My beats" });
  expect(getBeatNames()).toEqual(["Fourth floor", "Night bus"]);
  expect(api.projects[0]?.name).toBe("Fourth floor");
});

test("a beat that is opened again at once has the last changes", async () => {
  startFakeApi(signedIn());
  await openPage("/beats/2");
  setTempoTo(140);
  follow("My beats");
  await screen.findByRole("heading", { name: "My beats" });
  follow("Third floor");

  await screen.findByRole("textbox", { name: "Name of the beat" });
  expect(screen.getByRole("slider", { name: "Tempo" })).toHaveValue("140");
});

test("changing the draft never changes the beat that was open before", async () => {
  const api = startFakeApi(signedIn());
  await openPage("/beats/1");
  follow("beatroom");
  await screen.findByRole("button", { name: "Save" });
  setTempoTo(140);

  // Longer than an open beat takes to save itself.
  await new Promise((resolve) => setTimeout(resolve, SAVE_DELAY + 100));
  expect(api.projects).toEqual(signedIn().projects);
  expect(() => api.rooms.change("1", { type: "tempo", tempo: 77 })).toThrow("Nobody");
});

test("asks before leaving with changes that the room does not have", async () => {
  const confirm = vi.fn<(message: string) => boolean>(() => false);
  vi.stubGlobal("confirm", confirm);
  const api = startFakeApi({ ...signedIn(), failures: { "POST /api/projects/1/ticket": 0 } });
  const history = await openPage("/beats/1");
  setTempoTo(140);
  follow("My beats");

  await waitFor(() => expect(confirm).toHaveBeenCalledExactlyOnceWith(LEAVE_QUESTION));
  expect(history.location.pathname).toBe("/beats/1");

  api.failures = {};
  act(() => void window.dispatchEvent(new Event("online")));
  await waitFor(() => expect(api.projects[0]?.pattern.tempo).toBe(140));
  follow("My beats");
  expect(await screen.findByRole("heading", { name: "My beats" })).toBeVisible();
  expect(confirm).toHaveBeenCalledOnce();
});

test("asks before leaving with a name that cannot be saved", async () => {
  const confirm = vi.fn<(message: string) => boolean>(() => false);
  vi.stubGlobal("confirm", confirm);
  startFakeApi({ ...signedIn(), failures: { "PATCH /api/projects/1": 500 } });
  const history = await openPage("/beats/1");
  typeName("Last bus");
  follow("My beats");

  expect(await screen.findByText("Not saved, trying again")).toBeVisible();
  await waitFor(() => expect(confirm).toHaveBeenCalledExactlyOnceWith(LEAVE_QUESTION));
  expect(history.location.pathname).toBe("/beats/1");
  expect(getNameField()).toHaveValue("Last bus");

  confirm.mockReturnValue(true);
  follow("My beats");
  expect(await screen.findByRole("heading", { name: "My beats" })).toBeVisible();
});

test("shows what someone else changes, and keeps it after leaving", async () => {
  const api = startFakeApi(signedIn());
  await openPage("/beats/1");
  await waitFor(() => api.rooms.change("1", { type: "tempo", tempo: 77 }));

  await waitFor(() => expect(screen.getByRole("slider", { name: "Tempo" })).toHaveValue("77"));
  act(() => api.rooms.sendToAll({ type: "renamed", name: "Day bus" }));
  expect(await screen.findByDisplayValue("Day bus")).toBeVisible();

  follow("My beats");
  await screen.findByRole("heading", { name: "My beats" });
  follow("Night bus");
  await screen.findByRole("textbox", { name: "Name of the beat" });
  expect(screen.getByRole("slider", { name: "Tempo" })).toHaveValue("77");
});

test("saving a name does not take away the space before the next word", async () => {
  const api = startFakeApi(signedIn());
  await openPage("/beats/1");
  typeName("Last ");

  await waitFor(() => expect(getSavedNames(api)).toEqual(["Last"]), SAVE_WAIT);
  expect(await screen.findByText("Saved")).toBeVisible();
  expect(getNameField()).toHaveValue("Last ");
});

test("goes on without a connection, and saves everything when it comes back", async () => {
  const api = startFakeApi(signedIn());
  await openPage("/beats/1");
  await waitFor(() => expect(api.rooms.messages).toHaveLength(1));
  api.failures = { "POST /api/projects/1/ticket": 0 };
  act(() => api.rooms.disconnect());
  expect(await screen.findByText("Reconnecting")).toBeVisible();

  setTempoTo(140);
  expect(await screen.findByText("Not saved, trying again")).toBeVisible();
  expect(screen.getByRole("slider", { name: "Tempo" })).toHaveValue("140");

  api.failures = {};
  act(() => void window.dispatchEvent(new Event("online")));
  expect(await screen.findByText("Saved")).toBeVisible();
  expect(api.projects[0]?.pattern.tempo).toBe(140);
});

test("asks to sign in again when the session has ended", async () => {
  startFakeApi({ ...signedIn(), failures: { "POST /api/projects/1/ticket": 401 } });
  await openPage("/beats/1");

  expect(await screen.findByRole("link", { name: "sign in again" })).toBeVisible();
});

test("says that a beat was deleted from another page", async () => {
  startFakeApi({ ...signedIn(), failures: { "POST /api/projects/1/ticket": 404 } });
  await openPage("/beats/1");

  expect(await screen.findByText(/^This beat was deleted/)).toBeVisible();
  expect(screen.getByText("Not saved")).toBeVisible();
});

test("saves at once when the page goes to the background", async () => {
  const api = startFakeApi(signedIn());
  await openPage("/beats/1");
  typeName("Last bus");

  goToBackground();

  await waitFor(() => expect(api.projects[0]?.name).toBe("Last bus"), { timeout: 400 });
});

test("opens the newest version of a beat that changed on another device", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  const api = startFakeApi(signedIn());
  await openPage("/beats/1");
  follow("My beats");
  await screen.findByRole("heading", { name: "My beats" });

  const [first, second] = signedIn().projects;
  if (!first || !second) throw new Error("Missing projects");
  api.projects = [
    { ...first, pattern: setTempo(first.pattern, 77) as typeof first.pattern },
    second,
  ];
  vi.setSystemTime(Date.now() + 60_000);
  follow("Night bus");

  await screen.findByRole("textbox", { name: "Name of the beat" });
  expect(screen.getByRole("slider", { name: "Tempo" })).toHaveValue("77");
  vi.useRealTimers();
});

test("renames a beat from the wall, and Escape leaves it as it was", async () => {
  const api = startFakeApi(signedIn());
  await openPage("/beats");

  chooseOption("Third floor", "Rename");
  const input = screen.getByRole("textbox", { name: "New name" });
  expect(input).toHaveFocus();
  fireEvent.change(input, { target: { value: "Attic" } });
  // Prevented, or the browser would also press the button that takes the focus.
  expect(fireEvent.keyDown(input, { key: "Enter" })).toBe(false);

  await waitFor(() => expect(getBeatNames()).toEqual(["Attic", "Night bus"]));
  expect(screen.getByRole("button", { name: "Options for Attic" })).toHaveFocus();

  chooseOption("Attic", "Rename");
  const again = screen.getByRole("textbox", { name: "New name" });
  fireEvent.change(again, { target: { value: "Cellar" } });
  fireEvent.keyDown(again, { key: "Escape" });
  expect(getBeatNames()).toEqual(["Attic", "Night bus"]);
  expect(api.requests.filter(({ route }) => route.startsWith("PATCH"))).toHaveLength(1);
});

test("duplicates a beat with its sounds", async () => {
  const sounds = { kick: { id: "door", name: "Door" }, clap: { id: "glass", name: "Glass" } };
  const thirdFloor = { ...createProjectOf("2", "Third floor"), sounds };
  const api = startFakeApi({
    username: "ana",
    projects: [createProjectOf("1", "Night bus"), thirdFloor],
  });
  await openPage("/beats");
  chooseOption("Third floor", "Duplicate");

  await waitFor(() =>
    expect(getBeatNames()).toEqual(["Third floor (copy)", "Night bus", "Third floor"]),
  );
  expect(api.projects[0]?.pattern).toEqual(api.projects[2]?.pattern);
  const request = api.requests.find(({ route }) => route === "POST /api/projects");
  expect(request?.body).toMatchObject({ sounds: { kick: "door", clap: "glass" } });
});

test("deletes a beat only after asking", async () => {
  startFakeApi(signedIn());
  await openPage("/beats");
  chooseOption("Third floor", "Delete");
  const dialog = screen.getByRole("dialog", { name: "Delete “Third floor”?" });
  fireEvent.click(within(dialog).getByRole("button", { name: "Keep it" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(getBeatNames()).toHaveLength(2);

  chooseOption("Third floor", "Delete");
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }));

  await waitFor(() => expect(getBeatNames()).toEqual(["Night bus"]));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "My beats" })).toHaveFocus();
});

test.each([
  ["Rename", "PATCH /api/projects/2", "It could not be renamed. Try again in a moment."],
  ["Duplicate", "POST /api/projects", "It could not be duplicated. Try again in a moment."],
  ["Delete", "DELETE /api/projects/2", "It could not be deleted. Try again in a moment."],
])("%s explains when it fails", async (option, route, message) => {
  startFakeApi({ ...signedIn(), failures: { [route]: 500 } });
  await openPage("/beats");
  chooseOption("Third floor", option);
  if (option === "Rename") {
    const input = screen.getByRole("textbox", { name: "New name" });
    fireEvent.change(input, { target: { value: "Attic" } });
    fireEvent.blur(input);
  }
  if (option === "Delete")
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }));

  expect(await screen.findByText(message)).toBeInTheDocument();
  expect(getBeatNames()).toEqual(["Night bus", "Third floor"]);
});

test("the menu closes with Escape and when the focus leaves it", async () => {
  startFakeApi(signedIn());
  await openPage("/beats");
  const button = screen.getByRole("button", { name: "Options for Night bus" });

  fireEvent.click(button);
  expect(button).toHaveAttribute("aria-expanded", "true");
  fireEvent.keyDown(screen.getByRole("button", { name: "Rename" }), { key: "Escape" });
  expect(button).toHaveAttribute("aria-expanded", "false");
  expect(button).toHaveFocus();

  fireEvent.click(button);
  act(() => screen.getByRole("link", { name: "Third floor" }).focus());
  expect(button).toHaveAttribute("aria-expanded", "false");
});

test("creates an empty beat from the wall", async () => {
  const api = startFakeApi({ username: "ana" });
  await openPage("/beats");
  press("New beat");

  expect(await screen.findByDisplayValue("New beat")).toBeVisible();
  expect(api.projects).toHaveLength(1);
  expect(screen.queryAllByRole("button", { name: /, step \d+$/, pressed: true })).toEqual([]);
});

test("signing out goes back to the draft and forgets the beats", async () => {
  const api = startFakeApi(signedIn());
  const history = await openPage("/beats");
  expect(await screen.findByText("Signed in as ana")).toBeVisible();
  press("Sign out");

  expect(await screen.findByRole("link", { name: "Sign in" })).toBeVisible();
  expect(history.location.pathname).toBe("/");
  expect(api.requests.at(-1)?.route).toBe("DELETE /api/session");
});

test.each(["/beats", "/beats/1"])("%s asks to sign in without an account", async (path) => {
  startFakeApi();
  const history = await openPage(path);

  expect(await screen.findByRole("heading", { name: "Welcome back." })).toBeVisible();
  expect(history.location.pathname).toBe("/sign-in");
});

test("a beat that is not there has its own page", async () => {
  startFakeApi({ username: "ana" });
  await openPage("/beats/nothing");

  expect(await screen.findByRole("heading", { name: "There is nothing here." })).toBeVisible();
});

test("offers to try again when the wall does not load", async () => {
  const api = startFakeApi({ ...signedIn(), failures: { "GET /api/projects": 500 } });
  await openPage("/beats");
  expect(await screen.findByRole("heading", { name: "This page did not load." })).toBeVisible();

  api.failures = {};
  press("Try again");
  expect(await screen.findByRole("heading", { name: "My beats" })).toBeVisible();
});
