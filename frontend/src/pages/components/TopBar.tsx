import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/Wordmark";
import { ThemePicker } from "@/features/theme/components/ThemePicker";

export const TopBar = (): ReactNode => (
  <div className="flex items-center justify-between gap-3">
    <Link
      to="/"
      className="inline-flex min-h-11 items-center text-2xl leading-none font-extrabold tracking-[-0.045em] sm:text-3xl"
    >
      <Wordmark />
    </Link>
    <ThemePicker />
  </div>
);
