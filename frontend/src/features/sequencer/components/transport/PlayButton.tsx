import type { ReactNode } from "react";
import { PLAY_ICON, STOP_ICON } from "@/features/sequencer/constants";
import { useBeatStore } from "@/store/beatStore";

export const PlayButton = (): ReactNode => {
  const isPlaying = useBeatStore((state) => state.isPlaying);
  const togglePlaying = useBeatStore((state) => state.togglePlaying);

  return (
    <button
      type="button"
      onClick={togglePlaying}
      className="bg-content text-ground inline-flex h-11.5 min-w-28 items-center justify-center gap-2.5 text-lg font-bold"
    >
      <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 fill-current">
        <path d={isPlaying ? STOP_ICON : PLAY_ICON} />
      </svg>
      {isPlaying ? "Stop" : "Play"}
    </button>
  );
};
