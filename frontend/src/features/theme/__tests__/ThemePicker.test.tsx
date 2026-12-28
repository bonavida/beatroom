import { readFileSync } from "node:fs";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { ThemePicker } from "@/features/theme/ThemePicker";

const html = readFileSync("index.html", "utf8");
const [, startupScript = ""] = /<script>([\s\S]*?)<\/script>/.exec(html) ?? [];

/** Opens the page as a new visit: the script in `index.html` runs before React. */
const visit = ({ prefersDark = false } = {}) => {
  delete document.documentElement.dataset.theme;
  vi.stubGlobal("matchMedia", () => ({ matches: prefersDark }));
  window.eval(startupScript);
};

const getAppliedTheme = () => document.documentElement.dataset.theme;

beforeEach(() => localStorage.clear());

describe("the first visit", () => {
  test.each([
    [false, "light", "Light"],
    [true, "dark", "Dark"],
  ])("follows the device (prefers dark: %s)", (prefersDark, theme, label) => {
    visit({ prefersDark });
    render(<ThemePicker />);

    expect(getAppliedTheme()).toBe(theme);
    expect(screen.getByRole("radio", { name: label })).toBeChecked();
  });
});

test("applies a choice at once, and remembers it on the next visit", () => {
  visit({ prefersDark: true });
  render(<ThemePicker />);
  fireEvent.click(screen.getByRole("radio", { name: "Yellow" }));
  expect(getAppliedTheme()).toBe("yellow");

  visit({ prefersDark: true });
  expect(getAppliedTheme()).toBe("yellow");
});

test("ignores a saved theme that does not exist", () => {
  localStorage.setItem("beatroom:theme", "purple");
  visit();

  expect(getAppliedTheme()).toBe("light");
});

test("still changes the theme when storage is blocked", () => {
  visit();
  const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("Blocked", "SecurityError");
  });
  render(<ThemePicker />);
  fireEvent.click(screen.getByRole("radio", { name: "Dark" }));

  expect(getAppliedTheme()).toBe("dark");
  setItem.mockRestore();
});
