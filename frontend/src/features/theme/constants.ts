import type { ThemeId, ThemeOption } from "./types";

export const THEME_IDS = ["light", "dark", "yellow"] as const;

export const DEFAULT_THEME: ThemeId = "light";

export const THEME_STORAGE_KEY = "beatroom:theme";

export const THEME_OPTIONS: Readonly<Record<ThemeId, ThemeOption>> = {
  light: { label: "Light", swatch: "from-[#ffffff] to-[#0a66f0]" },
  dark: { label: "Dark", swatch: "from-[#101a52] to-[#ff7ab2]" },
  yellow: { label: "Yellow", swatch: "from-[#ffd60a] to-[#ff3b6b]" },
};
