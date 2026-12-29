import type { ReactNode } from "react";
import { Wordmark } from "@/components/Wordmark";
import { Poster } from "@/features/poster/components/Poster";
import { PosterNumber } from "@/features/poster/components/PosterNumber";
import { Sequencer } from "@/features/sequencer/components/Sequencer";
import { ThemePicker } from "@/features/theme/components/ThemePicker";
import { useBeatStore } from "@/store/beatStore";
import { usePageTitle } from "./hooks/usePageTitle";

export const HomePage = (): ReactNode => {
  usePageTitle();
  const pattern = useBeatStore((state) => state.pattern);

  return (
    <div className="mx-auto grid max-w-310 gap-3 px-4 py-4 text-[1.0625rem] sm:px-[3vw]">
      <header className="flex items-end justify-between gap-3">
        <h1
          tabIndex={-1}
          className="text-[clamp(2.25rem,8vw,5.25rem)] leading-[0.9] font-extrabold tracking-[-0.045em]"
        >
          <Wordmark />
        </h1>
        <div className="flex flex-col items-end">
          <ThemePicker />
          <PosterNumber />
        </div>
      </header>
      <main className="grid gap-3">
        <Poster pattern={pattern} className="h-[clamp(6.25rem,18vw,12.5rem)] w-full" />
        <Sequencer />
      </main>
    </div>
  );
};
