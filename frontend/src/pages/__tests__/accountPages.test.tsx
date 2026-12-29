import { createMemoryHistory } from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { App } from "@/App";
import { UNAVAILABLE_MESSAGE } from "@/features/auth/constants";

const answer =
  (status: number, body: object = {}) =>
  () =>
    Promise.resolve(Response.json(body, { status }));
const fetchApi = vi.fn<(request: Request) => Promise<Response>>();

const openPage = async (path: string) => {
  render(<App history={createMemoryHistory({ initialEntries: [path] })} />);
  await screen.findByRole("heading", { level: 1 });
};

const fillIn = (username: string, password: string) => {
  fireEvent.change(screen.getByLabelText("Username"), { target: { value: username } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: password } });
};

const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

beforeEach(() => {
  fetchApi.mockReset();
  vi.stubGlobal("fetch", fetchApi);
  vi.stubGlobal("scrollTo", vi.fn());
});

test("signs up and goes back to the beat", async () => {
  fetchApi.mockImplementation(answer(201, { username: "ana" }));
  await openPage("/sign-up");
  expect(document.title).toBe("Create an account - Beatroom");

  fillIn(" ana ", "correct horse");
  press("Create account");

  expect(await screen.findByRole("region", { name: "Sequencer" })).toBeVisible();
  expect(document.title).toBe("Beatroom");
  const request = fetchApi.mock.calls[0]?.[0];
  expect(request?.method).toBe("POST");
  expect(new URL(request?.url ?? "").pathname).toBe("/api/users");
  expect(await request?.json()).toEqual({ username: "ana", password: "correct horse" });
});

test("explains a mistake next to its field and moves there, without asking the API", async () => {
  await openPage("/sign-up");

  fillIn("ana", "short");
  press("Create account");

  const password = screen.getByLabelText("Password");
  await waitFor(() => expect(password).toHaveFocus());
  expect(password).toHaveAccessibleDescription("Use at least 8 characters");
  expect(password).toBeInvalid();
  expect(screen.getByLabelText("Username")).toBeValid();
  expect(fetchApi).not.toHaveBeenCalled();
});

test("says that a username is taken and keeps what was typed", async () => {
  fetchApi.mockImplementation(answer(409, { detail: "This username is taken" }));
  await openPage("/sign-up");

  fillIn("ana", "correct horse");
  press("Create account");

  const username = screen.getByLabelText("Username");
  await waitFor(() => expect(username).toHaveAccessibleDescription("This username is taken"));
  expect(username).toHaveFocus();
  expect(username).toHaveValue("ana");
});

test.each([
  ["wrong credentials", answer(401), "Wrong username or password"],
  ["credentials that nobody can have", answer(422), "Wrong username or password"],
  ["an error of the API", answer(500), UNAVAILABLE_MESSAGE],
  ["no connection", () => Promise.reject(new TypeError()), UNAVAILABLE_MESSAGE],
])("explains %s when signing in", async (_, respond, message) => {
  fetchApi.mockImplementation(respond);
  await openPage("/sign-in");

  fillIn("ana", "wrong horse");
  press("Sign in");

  await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(message));
  expect(screen.getByRole("heading", { name: "Welcome back." })).toBeVisible();
});

test("sends the form once, however many times it is pressed", async () => {
  fetchApi.mockReturnValue(new Promise(() => undefined));
  await openPage("/sign-in");

  fillIn("ana", "correct horse");
  press("Sign in");
  fireEvent.click(await screen.findByRole("button", { name: "One moment" }));
  // A second request would leave a moment after the click, not during it.
  await new Promise((resolve) => setTimeout(resolve, 20));

  expect(fetchApi).toHaveBeenCalledOnce();
});

test("shows and hides the password", async () => {
  await openPage("/sign-in");
  expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");

  press("Show password");
  expect(screen.getByLabelText("Password")).toHaveAttribute("type", "text");

  press("Hide password");
  expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
});

test("moves the focus to the heading of the next page, but not of the first one", async () => {
  await openPage("/sign-in");
  expect(document.body).toHaveFocus();

  fireEvent.click(screen.getByRole("link", { name: "Create an account" }));

  await waitFor(() =>
    expect(screen.getByRole("heading", { name: "Keep this beat." })).toHaveFocus(),
  );
});

test("offers a way back from an address that does not exist", async () => {
  await openPage("/nowhere");

  expect(screen.getByRole("heading", { name: "There is nothing here." })).toBeVisible();
  expect(screen.getByRole("link", { name: "Make a beat" })).toHaveAttribute("href", "/");
});
