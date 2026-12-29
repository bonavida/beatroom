import { useEffect } from "react";
import { useBeatStore } from "./beatStore";

/** Keeps the highlighted step in time with the audio, once per frame, while the pattern plays. */
export const usePlayhead = (): void => {
  const isPlaying = useBeatStore((state) => state.isPlaying);
  const syncCurrentStep = useBeatStore((state) => state.syncCurrentStep);

  useEffect(() => {
    if (!isPlaying) return;

    let frame = 0;
    const update = () => {
      syncCurrentStep();
      frame = requestAnimationFrame(update);
    };
    update();

    return () => cancelAnimationFrame(frame);
  }, [isPlaying, syncCurrentStep]);
};
