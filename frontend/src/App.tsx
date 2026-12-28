import type { ReactNode } from "react";
import { Sequencer } from "@/features/sequencer/Sequencer";
import { ThemePicker } from "@/features/theme/ThemePicker";

export const App = (): ReactNode => (
  <div className="mx-auto grid max-w-310 gap-4 px-4 py-4 text-[1.0625rem] sm:px-[3vw]">
    <header className="flex items-end justify-between gap-3">
      <h1 className="text-[clamp(2.25rem,8vw,5.25rem)] leading-[0.9] font-extrabold tracking-[-0.045em]">
        beatroom
      </h1>
      <ThemePicker />
    </header>
    <main>
      <Sequencer />
    </main>
  </div>
);
