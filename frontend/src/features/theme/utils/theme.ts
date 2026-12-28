import { DEFAULT_THEME, THEME_IDS, THEME_STORAGE_KEY } from "@/features/theme/constants";
import type { ThemeId } from "@/features/theme/types";

const isThemeId = (value: unknown): value is ThemeId => THEME_IDS.some((id) => id === value);

/** The theme that the script in `index.html` chose before the first paint. */
export const getTheme = (): ThemeId => {
  const { theme } = document.documentElement.dataset;
  return isThemeId(theme) ? theme : DEFAULT_THEME;
};

export const applyTheme = (theme: ThemeId): void => {
  document.documentElement.dataset.theme = theme;
  document.querySelector('link[rel="icon"]')?.setAttribute("href", `/favicon-${theme}.svg`);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage can be blocked or full. The theme still applies to this visit.
  }
};
