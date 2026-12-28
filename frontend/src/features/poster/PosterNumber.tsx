import type { ReactNode } from "react";
import { useBeatStore } from "@/store/beatStore";
import { getPosterNumber } from "./posterArt";

export const PosterNumber = (): ReactNode => {
  const number = useBeatStore(({ pattern }) => getPosterNumber(pattern));

  return (
    <p className="text-[clamp(1rem,2.2vw,1.5rem)] leading-tight font-bold tracking-[-0.02em] tabular-nums">
      no. {number}
    </p>
  );
};
