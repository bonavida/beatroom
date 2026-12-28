import { useEffect } from "react";
import { useSequencerStore } from "./store";

/** Keeps the highlighted step in time with the audio, once per frame, while the pattern plays. */
export const usePlayhead = (): void => {
  const isPlaying = useSequencerStore((state) => state.isPlaying);
  const syncCurrentStep = useSequencerStore((state) => state.syncCurrentStep);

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
