import type { THEME_IDS } from "./constants";

export type ThemeId = (typeof THEME_IDS)[number];

export interface ThemeOption {
  label: string;
  /** Half ground, half ink. Written out because each option shows its own theme, not the current one. */
  swatch: string;
}
