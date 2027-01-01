import { createMemoryHistory } from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import type { AudioEngine } from "@/audio/types";
import { App } from "@/App";
import { setTempo } from "@/pattern/editPattern";
import { useBeatStore } from "@/store/beatStore";
import { createProjectOf, startFakeApi } from "@/test/fakeApi";

/** Browsers' audio does not exist in jsdom. */
const engine = vi.hoisted(() => ({
  start: vi.fn<AudioEngine["start"]>(),
  stop: vi.fn<AudioEngine["stop"]>(),
  preview: vi.fn<AudioEngine["preview"]>(),
  previewNote: vi.fn<AudioEngine["previewNote"]>(),
  getCurrentStep: vi.fn<AudioEngine["getCurrentStep"]>(),
}));

vi.mock("@/audio/engine", () => ({ createAudioEngine: () => engine }));

const LINK = `${window.location.origin}/shared/token-1`;

const openPage = async (path: string) => {
  const history = createMemoryHistory({ initialEntries: [path] });
  render(<App history={history} />);
  await screen.findByRole("heading", { level: 1 });
  return history;
};

const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const signedIn = () => ({ username: "ana", projects: [createProjectOf("1", "Night bus")] });
const shared = () => ({
  projects: [{ ...createProjectOf("1", "Night bus"), shareToken: "token-1" }],
});

const stubClipboard = (writeText: (text: string) => Promise<void>) =>
  vi.stubGlobal("navigator", { ...window.navigator, clipboard: { writeText } });

/** jsdom does not have it. */
const stubOldCopy = (isCopied: boolean) => {
  const execCommand = vi.fn<Document["execCommand"]>().mockReturnValue(isCopied);
  document.execCommand = execCommand;
  return execCommand;
};

beforeEach(() => {
  localStorage.clear();
  vi.resetAllMocks();
  useBeatStore.setState(useBeatStore.getInitialState(), true);
  vi.stubGlobal("scrollTo", vi.fn());
});

test.each([
  ["Make it together", `${window.location.origin}/join/invite-1`, "inviteToken"],
  ["Just listen", LINK, "shareToken"],
] as const)("%s: creates a link, copies it, and turns it off", async (title, link, token) => {
  const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue();
  stubClipboard(writeText);
  const api = startFakeApi(signedIn());
  await openPage("/beats/1");

  press("Share");
  const setting = within(screen.getByRole("region", { name: title }));
  const button = setting.getByRole("button", { name: "Create link" });
  button.focus();
  fireEvent.click(button);

  expect(await setting.findByRole("textbox")).toHaveValue(link);
  expect(button).toHaveFocus();
  press("Copy");
  expect(await screen.findByRole("button", { name: "Copied!" })).toBeVisible();
  expect(screen.getByText("Link copied")).toBeInTheDocument();
  expect(writeText).toHaveBeenCalledExactlyOnceWith(link);

  press("Turn off the link");
  await waitFor(() =>
    expect(screen.getAllByRole("button", { name: "Create link" })).toHaveLength(2),
  );
  expect(api.projects[0]?.[token]).toBeNull();
});

test("selects the link when the browser does not allow copying", async () => {
  stubClipboard(() => Promise.reject(new DOMException("Blocked", "NotAllowedError")));
  stubOldCopy(false);
  startFakeApi({ ...signedIn(), ...shared() });
  await openPage("/beats/1");
  press("Share");
  press("Copy");

  expect(await screen.findByText(/The link is selected/)).toBeVisible();
  const input = screen.getByRole<HTMLInputElement>("textbox", { name: "Link, Just listen" });
  expect([input.selectionStart, input.selectionEnd]).toEqual([0, LINK.length]);
});

test.each([
  ["refuses", () => Promise.reject(new DOMException("Blocked", "NotAllowedError"))],
  ["never answers", () => new Promise<void>(() => {})],
])("copies in the old way when the clipboard %s", async (_case, writeText) => {
  stubClipboard(writeText);
  const execCommand = stubOldCopy(true);
  startFakeApi({ ...signedIn(), ...shared() });
  await openPage("/beats/1");
  press("Share");
  press("Copy");

  expect(await screen.findByRole("button", { name: "Copied!" }, { timeout: 2000 })).toBeVisible();
  expect(execCommand).toHaveBeenCalledExactlyOnceWith("copy");
});

test("says that it was copied every time", async () => {
  stubClipboard(() => Promise.resolve());
  startFakeApi({ ...signedIn(), ...shared() });
  await openPage("/beats/1");
  press("Share");
  press("Copy");
  await screen.findByRole("button", { name: "Copied!" });

  expect(await screen.findByRole("button", { name: "Copy" }, { timeout: 3000 })).toBeVisible();
  press("Copy");
  expect(await screen.findByRole("button", { name: "Copied!" })).toBeVisible();
});

test.each([
  ["Create link", signedIn(), "PUT /api/projects/1/share"],
  ["Turn off the link", { ...signedIn(), ...shared() }, "DELETE /api/projects/1/share"],
])("%s explains when it fails", async (button, state, route) => {
  startFakeApi({ ...state, failures: { [route]: 500 } });
  await openPage("/beats/1");
  press("Share");
  const setting = within(screen.getByRole("region", { name: "Just listen" }));
  fireEvent.click(setting.getByRole("button", { name: button }));

  expect(await screen.findByText("It did not work. Try again in a moment.")).toBeVisible();
  expect(setting.getByRole("button", { name: button })).toBeVisible();
});

test("the wall shows what is shared, and warns before deleting it", async () => {
  startFakeApi({
    username: "ana",
    projects: [createProjectOf("2", "Third floor"), createProjectOf("1", "Night bus")],
  });
  await openPage("/beats");
  expect(screen.queryByText(/, shared/)).not.toBeInTheDocument();
  press("Options for Night bus");
  press("Share");
  fireEvent.click(
    within(screen.getByRole("region", { name: "Make it together" })).getByRole("button"),
  );
  await screen.findByRole("textbox", { name: "Link, Make it together" });
  press("Done");

  const cards = within(screen.getByRole("main")).getAllByRole("link");
  expect(cards.map((link) => link.textContent)).toEqual(["Third floor", "Night bus"]);
  expect(screen.getByText(/, shared/)).toBeVisible();

  press("Options for Night bus");
  press("Delete");
  expect(screen.getByText(/Its links will stop working too/)).toBeVisible();
});

test("anyone can open a link and play the beat, which stops on leaving", async () => {
  const { projects } = shared();
  const [project] = projects;
  if (!project) throw new Error("Missing project");
  const api = startFakeApi({
    projects: [{ ...project, pattern: setTempo(project.pattern, 77) as typeof project.pattern }],
  });
  await openPage("/shared/token-1");

  expect(screen.getByRole("heading", { name: "Night bus" })).toBeVisible();
  await waitFor(() => expect(document.title).toBe("Night bus - Beatroom"));
  expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  press("Play");
  expect(engine.start).toHaveBeenCalledOnce();
  expect(useBeatStore.getState().pattern.tempo).toBe(77);

  fireEvent.click(screen.getByRole("link", { name: "Make your own" }));
  expect(await screen.findByRole("slider", { name: "Tempo" })).toHaveValue("100");
  expect(engine.stop).toHaveBeenCalledOnce();
  expect(localStorage.getItem("beatroom:draft")).toBeNull();
  expect(api.requests.map(({ route }) => route)).not.toContain("GET /api/projects");
});

test("a link that was turned off says so, and offers to make a beat", async () => {
  startFakeApi();
  await openPage("/shared/gone");

  expect(screen.getByRole("heading", { name: "This link no longer works." })).toBeVisible();
  await waitFor(() => expect(document.title).toBe("Broken link - Beatroom"));
  expect(screen.getByRole("link", { name: "Make a beat" })).toHaveAttribute("href", "/");
});

test("a link that does not load is not taken for a broken one", async () => {
  startFakeApi({ failures: { "GET /api/shared/token-1": 0 } });
  await openPage("/shared/token-1");

  expect(screen.getByRole("heading", { name: "This page did not load." })).toBeVisible();
});
