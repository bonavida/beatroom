import type { ReactNode } from "react";
import { ClearButton } from "./ClearButton";
import { PlayButton } from "./PlayButton";
import { SwingSlider } from "./SwingSlider";
import { TempoSlider } from "./TempoSlider";

/**
 * One row on wide screens. On narrow ones there is no room for the swing, which goes below, and only the
 * main controls stay in view. `contents` removes the box that each layout does not need.
 */
export const Transport = (): ReactNode => (
  <div className="max-md:contents md:flex md:items-center md:gap-x-6 md:border-y-3 md:py-1.75">
    <div className="bg-ground max-md:sticky max-md:top-0 max-md:z-10 max-md:flex max-md:items-center max-md:gap-x-3 max-md:border-y-3 max-md:py-1.75 md:contents">
      <PlayButton />
      <TempoSlider />
      <ClearButton />
    </div>
    <SwingSlider />
  </div>
);
