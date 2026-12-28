import type { ReactNode } from "react";
import { useSequencerStore } from "@/features/sequencer/store";
import { getPosterNumber } from "./posterArt";

export const PosterNumber = (): ReactNode => {
  const number = useSequencerStore(({ pattern }) => getPosterNumber(pattern));

  return (
    <p className="text-[clamp(1rem,2.2vw,1.5rem)] leading-tight font-bold tracking-[-0.02em] tabular-nums">
      no. {number}
    </p>
  );
};
