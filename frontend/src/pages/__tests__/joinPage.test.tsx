import { createMemoryHistory } from "@tanstack/react-router";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { App } from "@/App";
import { useBeatStore } from "@/store/beatStore";
import type { Person, Place } from "@/store/types";
import { createProjectOf, startFakeApi } from "@/test/fakeApi";

const invited = () => ({
  projects: [{ ...createProjectOf("1", "Night bus"), inviteToken: "invite-1" }],
});

const createPerson = (id: number, name: string, place: Place | null = null): Person => ({
  id,
  name,
  mark: id % 8,
  isOwner: false,
  place,
});

const openPage = (path: string) => {
  const history = createMemoryHistory({ initialEntries: [path] });
  render(<App history={history} />);
  return history;
};

const openBeat = async () => {
  const history = openPage("/join/invite-1");
  await screen.findByRole("heading", { name: "Night bus" });
  return history;
};

const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
/** Marks are only for the eye, so there is no text to look for. */
const getMarkCount = (role: string, name: string) =>
  screen.getByRole(role, { name }).querySelectorAll("svg[viewBox='0 0 32 32'].fill-empty").length;
const getTempo = () => screen.getByRole("slider", { name: "Tempo" });

beforeEach(() => {
  localStorage.clear();
  useBeatStore.setState(useBeatStore.getInitialState(), true);
  vi.stubGlobal("scrollTo", vi.fn());
});

test("someone without an account changes the beat, but not its name or its links", async () => {
  const api = startFakeApi(invited());
  await openBeat();
  await waitFor(() => expect(document.title).toBe("Night bus - Beatroom"));
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Share" })).not.toBeInTheDocument();

  fireEvent.change(getTempo(), { target: { value: 140 } });
  await waitFor(() => expect(api.projects[0]?.pattern.tempo).toBe(140));
  expect(await screen.findByText("Saved")).toBeVisible();

  act(() => api.rooms.sendToAll({ type: "renamed", name: "Day bus" }));
  expect(await screen.findByRole("heading", { name: "Day bus" })).toBeVisible();

  act(() => api.rooms.setOthers([createPerson(101, "leo", { section: "bass", cell: null })]));
  await waitFor(() => expect(getMarkCount("tab", "Bass")).toBe(1));
  fireEvent.click(screen.getByRole("link", { name: "New beat" }));
  await screen.findByRole("button", { name: "Save" });
  expect(getMarkCount("tab", "Bass")).toBe(0);
  expect(getTempo()).toHaveValue("100");
  expect(localStorage.getItem("beatroom:draft")).toBeNull();
});

test("shows who is there, and where", async () => {
  const api = startFakeApi(invited());
  await openBeat();
  expect(screen.queryByRole("button", { name: /people here/ })).not.toBeInTheDocument();

  const others = [
    createPerson(101, "leo", { section: "drums", cell: { row: 0, step: 1 } }),
    createPerson(102, "Guest 1", { section: "bass", cell: null }),
  ];
  act(() => api.rooms.setOthers(others));
  fireEvent.click(await screen.findByRole("button", { name: "3 people here" }));

  const dialog = within(screen.getByRole("dialog", { name: "3 people here" }));
  expect(dialog.getAllByRole("listitem").map(({ textContent }) => textContent)).toEqual([
    "Person 1, you",
    "leoDrums",
    "Guest 1Bass",
  ]);
  expect(dialog.queryByRole("button", { name: "Invite someone" })).not.toBeInTheDocument();
  press("Done");

  expect(getMarkCount("button", "Kick, step 2")).toBe(1);
  expect(getMarkCount("button", "Kick, step 3")).toBe(0);
  expect(getMarkCount("tab", "Bass")).toBe(1);
  expect(getMarkCount("tab", "Drums")).toBe(0);

  act(() => api.rooms.setOthers([]));
  await waitFor(() =>
    expect(screen.queryByRole("button", { name: /people here/ })).not.toBeInTheDocument(),
  );
});

test("tells the others where this page is, with the mouse, the keyboard or a finger", async () => {
  const api = startFakeApi(invited());
  await openBeat();
  const expectPlace = (place: Place) =>
    waitFor(() => expect(api.rooms.messages.at(-1)).toEqual({ type: "place", place }));
  await expectPlace({ section: "drums", cell: null });

  const snare = screen.getByRole("button", { name: "Snare, step 5" });
  fireEvent.pointerEnter(snare, { pointerType: "touch" });
  fireEvent.pointerLeave(screen.getByRole("tabpanel"), { pointerType: "touch" });
  await expectPlace({ section: "drums", cell: { row: 1, step: 4 } });

  fireEvent.pointerLeave(screen.getByRole("tabpanel"), { pointerType: "mouse" });
  await expectPlace({ section: "drums", cell: null });
  act(() => snare.focus());
  await expectPlace({ section: "drums", cell: { row: 1, step: 4 } });

  fireEvent.click(screen.getByRole("tab", { name: "Lead" }));
  await expectPlace({ section: "lead", cell: null });
});

test("a full beat can be tried again", async () => {
  const api = startFakeApi(invited());
  api.rooms.isFull = true;
  openPage("/join/invite-1");
  expect(await screen.findByRole("heading", { name: "This beat is full." })).toBeVisible();

  api.rooms.isFull = false;
  press("Try again");
  expect(await screen.findByRole("heading", { name: "Night bus" })).toBeVisible();
});

test("a link that was turned off says so", async () => {
  startFakeApi();
  openPage("/join/gone");

  expect(await screen.findByRole("heading", { name: "This link no longer works." })).toBeVisible();
  await waitFor(() => expect(document.title).toBe("Broken link - Beatroom"));
});

test("a beat that does not load is not taken for a broken link", async () => {
  startFakeApi({ ...invited(), failures: { "POST /api/invites/invite-1/ticket": 0 } });
  openPage("/join/invite-1");

  expect(await screen.findByRole("heading", { name: "This page did not load." })).toBeVisible();
});

test("explains why the changes are not saved when the owner turns off the link", async () => {
  const api = startFakeApi(invited());
  await openBeat();
  act(() => api.rooms.sayGoodbye("removed"));

  expect(await screen.findByText(/^The owner turned off the link/)).toBeVisible();
  expect(screen.getByText("Not saved")).toBeVisible();
  fireEvent.change(getTempo(), { target: { value: 140 } });
  expect(getTempo()).toHaveValue("140");
});

test("the owner invites someone from the list of people", async () => {
  const api = startFakeApi({ username: "ana", projects: [createProjectOf("1", "Night bus")] });
  openPage("/beats/1");
  await screen.findByRole("textbox", { name: "Name of the beat" });
  act(() => api.rooms.setOthers([createPerson(101, "leo")]));
  fireEvent.click(await screen.findByRole("button", { name: "2 people here" }));
  press("Invite someone");

  expect(await screen.findByRole("dialog", { name: "Share this beat" })).toBeVisible();
});
