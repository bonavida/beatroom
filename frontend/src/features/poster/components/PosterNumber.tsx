import type { ReactNode } from "react";
import { getPosterNumber } from "@/features/poster/utils/posterNumber";
import { useBeatStore } from "@/store/beatStore";

export const PosterNumber = (): ReactNode => {
  const number = useBeatStore(({ pattern }) => getPosterNumber(pattern));

  return (
    <p className="text-[clamp(1rem,2.2vw,1.5rem)] leading-tight font-bold tracking-[-0.02em] whitespace-nowrap tabular-nums">
      no. {number}
    </p>
  );
};
