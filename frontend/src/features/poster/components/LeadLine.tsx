import type { ReactNode } from "react";
import type { PosterShape } from "@/features/poster/types";
import { getCenter, toHeight } from "@/features/poster/utils/position";

interface LeadLineProps {
  dots: readonly PosterShape[];
}

/** Joins each note with the next one. Separate lines, because only they accept percentages. */
export const LeadLine = ({ dots }: LeadLineProps): ReactNode =>
  dots.slice(1).map((dot, index) => {
    const previous = dots[index] ?? dot;

    return (
      <line
        key={dot.step}
        x1={getCenter(previous.step)}
        y1={toHeight(previous.y)}
        x2={getCenter(dot.step)}
        y2={toHeight(dot.y)}
        className="stroke-content [stroke-width:clamp(2px,0.35vw,4px)]"
      />
    );
  });
