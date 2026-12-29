import { type ReactNode, useState } from "react";
import { THEME_IDS, THEME_OPTIONS } from "@/features/theme/constants";
import type { ThemeId } from "@/features/theme/types";
import { applyTheme, getTheme } from "@/features/theme/utils/theme";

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
            className={`border-content ring-content ring-offset-ground size-6.5 rounded-full border-2 bg-linear-to-r from-50% to-50% ring-offset-3 peer-checked:ring-3 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-8 ${THEME_OPTIONS[id].swatch}`}
          />
          <span className="sr-only">{THEME_OPTIONS[id].label}</span>
        </label>
      ))}
    </fieldset>
  );
};
