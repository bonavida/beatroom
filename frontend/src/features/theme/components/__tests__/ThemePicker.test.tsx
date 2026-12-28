import { readFileSync } from "node:fs";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { ThemePicker } from "@/features/theme/components/ThemePicker";
import { THEME_IDS } from "@/features/theme/constants";

const html = readFileSync("index.html", "utf8");
const [, startupScript = ""] = /<script>([\s\S]*?)<\/script>/.exec(html) ?? [];

/** Opens the page as a new visit: the script in `index.html` runs before React. */
const visit = ({ prefersDark = false } = {}) => {
  delete document.documentElement.dataset.theme;
  document.head.innerHTML = '<link rel="icon" />';
  vi.stubGlobal("matchMedia", () => ({ matches: prefersDark }));
  window.eval(startupScript);
};

const getAppliedTheme = () => document.documentElement.dataset.theme;
const getIcon = () => document.querySelector('link[rel="icon"]')?.getAttribute("href");

beforeEach(() => localStorage.clear());

describe("the first visit", () => {
  test.each([
    [false, "light", "Light"],
    [true, "dark", "Dark"],
  ])("follows the device (prefers dark: %s)", (prefersDark, theme, label) => {
    visit({ prefersDark });
    render(<ThemePicker />);

    expect(getAppliedTheme()).toBe(theme);
    expect(getIcon()).toBe(`/favicon-${theme}.svg`);
    expect(screen.getByRole("radio", { name: label })).toBeChecked();
  });
});

test("applies a choice at once, and remembers it on the next visit", () => {
  visit({ prefersDark: true });
  render(<ThemePicker />);
  fireEvent.click(screen.getByRole("radio", { name: "Yellow" }));
  expect(getAppliedTheme()).toBe("yellow");
  expect(getIcon()).toBe("/favicon-yellow.svg");

  visit({ prefersDark: true });
  expect(getAppliedTheme()).toBe("yellow");
  expect(getIcon()).toBe("/favicon-yellow.svg");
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

// Icons are separate files, so they repeat the colors of the themes.
test.each(THEME_IDS)("the %s icon uses the colors of its theme", (theme) => {
  const css = readFileSync("src/index.css", "utf8");
  const selector = theme === "light" ? ":root" : `[data-theme="${theme}"]`;
  const [, block = ""] = css.split(`${selector} {`);
  const colors = ["ink-a", "ink-b"].map(
    (name) => new RegExp(`--${name}: (#\\w+)`).exec(block)?.[1],
  );
  const icon = readFileSync(`public/favicon-${theme}.svg`, "utf8");

  expect([...icon.matchAll(/fill="(#\w+)"/g)].map(([, color]) => color).toSorted()).toEqual(
    colors.toSorted(),
  );
});
