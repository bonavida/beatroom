import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/Wordmark";
import { ThemePicker } from "@/features/theme/components/ThemePicker";

interface TopBarProps {
  /** A link next to the logo. */
  children?: ReactNode;
}

export const TopBar = ({ children }: TopBarProps): ReactNode => (
  <div className="flex flex-wrap items-center justify-between gap-x-3">
    <div className="flex items-center gap-x-5">
      <Link
        to="/"
        className="inline-flex min-h-11 items-center text-2xl leading-none font-extrabold tracking-[-0.045em] whitespace-nowrap sm:text-3xl"
      >
        <Wordmark />
      </Link>
      {children}
    </div>
    <ThemePicker />
  </div>
);
