import type { ReactNode } from "react";
import { FLASH_CLASSES } from "@/features/poster/constants";
import type { BassBar, PosterShape } from "@/features/poster/types";
import { useBeatStore } from "@/store/beatStore";
import { PrintedBar } from "./PrintedBar";
import { PrintedShape } from "./PrintedShape";

interface FlashProps {
  shapes: readonly PosterShape[];
  bars: readonly BassBar[];
}

/** Lights up what is being heard. On its own, so the rest of the poster is not drawn at every step. */
export const Flash = ({ shapes, bars }: FlashProps): ReactNode => {
  const currentStep = useBeatStore((state) => state.currentStep);

  return (
    <>
      {bars
        .filter(({ step }) => step === currentStep)
        .map((bar) => (
          <PrintedBar key={bar.step} bar={bar} className={FLASH_CLASSES} />
        ))}
      {shapes
        .filter(({ step }) => step === currentStep)
        .map((shape) => (
          <PrintedShape
            key={`${shape.trackId}-${shape.step}`}
            shape={shape}
            className={FLASH_CLASSES}
          />
        ))}
    </>
  );
};
