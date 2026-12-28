import type { ReactNode } from "react";
import { INK_CLASSES, LEAD_FLASH_SCALE } from "@/features/poster/constants";
import { getBassBars, getDrumShapes, getLeadDots } from "@/features/poster/utils/posterArt";
import { useBeatStore } from "@/store/beatStore";
import { Flash } from "./Flash";
import { LeadLine } from "./LeadLine";
import { PrintedBar } from "./PrintedBar";
import { PrintedShape } from "./PrintedShape";

/** Hidden from assistive technology, because the grid already holds the same information. */
export const Poster = (): ReactNode => {
  const pattern = useBeatStore((state) => state.pattern);
  const bars = getBassBars(pattern);
  const drums = getDrumShapes(pattern);
  const dots = getLeadDots(pattern);
  const growingDots = dots.map((dot) => ({ ...dot, scale: dot.scale * LEAD_FLASH_SCALE }));

  return (
    <svg
      aria-hidden="true"
      data-testid="poster"
      className="isolate h-[clamp(6.25rem,18vw,12.5rem)] w-full"
    >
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
