import type { ReactNode } from "react";
import { PlayIcon } from "@/components/PlayIcon";
import { useBeatStore } from "@/store/beatStore";

export const PlayButton = (): ReactNode => {
  const isPlaying = useBeatStore((state) => state.isPlaying);
  const togglePlaying = useBeatStore((state) => state.togglePlaying);

  return (
    <button
      type="button"
      onClick={togglePlaying}
      className="bg-content text-ground inline-flex h-11.5 min-w-28 items-center justify-center gap-2.5 text-lg font-bold max-[359px]:min-w-22"
    >
      <PlayIcon isPlaying={isPlaying} />
      {isPlaying ? "Stop" : "Play"}
    </button>
  );
};
