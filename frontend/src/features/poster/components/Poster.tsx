import type { ReactNode } from "react";
import { INK_CLASSES, LEAD_FLASH_SCALE } from "@/features/poster/constants";
import { getBassBars, getDrumShapes, getLeadDots } from "@/features/poster/utils/posterArt";
import type { Pattern } from "@/pattern/types";
import { Flash } from "./Flash";
import { LeadLine } from "./LeadLine";
import { PrintedBar } from "./PrintedBar";
import { PrintedShape } from "./PrintedShape";

interface PosterProps {
  pattern: Pattern;
  /** Its size. */
  className: string;
}

/** Hidden from assistive technology, because the grid already holds the same information. */
export const Poster = ({ pattern, className }: PosterProps): ReactNode => {
  const bars = getBassBars(pattern);
  const drums = getDrumShapes(pattern);
  const dots = getLeadDots(pattern);
  const growingDots = dots.map((dot) => ({ ...dot, scale: dot.scale * LEAD_FLASH_SCALE }));

  return (
    <svg aria-hidden="true" data-testid="poster" className={`isolate block ${className}`}>
      {bars.map((bar) => (
        <PrintedBar key={bar.step} bar={bar} className="fill-ink-b mix-blend-multiply" />
      ))}
      {drums.map((shape) => (
        <PrintedShape
          key={`${shape.trackId}-${shape.step}`}
          shape={shape}
          className={`mix-blend-multiply ${INK_CLASSES[shape.ink]}`}
        />
      ))}
      <LeadLine dots={dots} />
      {dots.map((dot) => (
        <PrintedShape key={dot.step} shape={dot} className="fill-content" />
      ))}
      <Flash shapes={[...drums, ...growingDots]} bars={bars} />
    </svg>
  );
};
