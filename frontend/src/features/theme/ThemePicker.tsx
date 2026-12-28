import { type ReactNode, useState } from "react";
import { applyTheme, getTheme, THEME_IDS, type ThemeId } from "./theme";

interface ThemeOption {
  label: string;
  /** Half ground, half ink. Written out because each option shows its own theme, not the current one. */
  swatch: string;
}

const OPTIONS: Record<ThemeId, ThemeOption> = {
  light: { label: "Light", swatch: "from-[#ffffff] to-[#0a66f0]" },
  dark: { label: "Dark", swatch: "from-[#101a52] to-[#ff7ab2]" },
  yellow: { label: "Yellow", swatch: "from-[#ffd60a] to-[#ff3b6b]" },
};

export const ThemePicker = (): ReactNode => {
  const [theme, setTheme] = useState(getTheme);

  const choose = (nextTheme: ThemeId) => {
    applyTheme(nextTheme);
    setTheme(nextTheme);
  };

  return (
    <fieldset className="-mr-2 flex">
      <legend className="sr-only">Theme</legend>
      {THEME_IDS.map((id) => (
        <label key={id} className="relative grid size-11 place-items-center">
          <input
            type="radio"
            name="theme"
            className="peer sr-only"
            checked={theme === id}
            onChange={() => choose(id)}
          />
          <span
            aria-hidden="true"
            className={`border-content ring-content ring-offset-ground size-6.5 rounded-full border-2 bg-linear-to-r from-50% to-50% ring-offset-3 peer-checked:ring-3 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-8 ${OPTIONS[id].swatch}`}
          />
          <span className="sr-only">{OPTIONS[id].label}</span>
        </label>
      ))}
    </fieldset>
  );
};
