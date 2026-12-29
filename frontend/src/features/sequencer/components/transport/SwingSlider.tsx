import type { ReactNode } from "react";
import { SWING_INCREMENT } from "@/features/sequencer/constants";
import { getSwingLabel } from "@/features/sequencer/utils/swingLabel";
import { MAX_SWING, MIN_SWING } from "@/pattern/constants";
import { useBeatStore } from "@/store/beatStore";

export const SwingSlider = (): ReactNode => {
  const swing = useBeatStore(({ pattern }) => pattern.swing);
  const setSwing = useBeatStore((state) => state.setSwing);
  const label = getSwingLabel(swing);

  return (
    <label className="flex min-w-0 items-center gap-2.5 font-semibold md:order-1 md:max-w-75 md:flex-1">
      <span>Swing</span>
      <input
        type="range"
        min={MIN_SWING}
        max={MAX_SWING}
        step={SWING_INCREMENT}
        value={swing}
        aria-valuetext={label}
        onChange={({ target }) => setSwing(target.valueAsNumber)}
        className="w-full min-w-0"
      />
      <span aria-hidden="true" className="min-w-16">
        {label}
      </span>
    </label>
  );
};
