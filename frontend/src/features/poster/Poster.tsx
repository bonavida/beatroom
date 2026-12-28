import type { ReactNode } from "react";
import { useSequencerStore } from "@/features/sequencer/store";
import { STEP_COUNT } from "@/pattern/pattern";
import {
  type BassBar,
  getBassBars,
  getDrumShapes,
  getLeadDots,
  type Ink,
  POSTER_HEIGHT,
  type PosterShape,
} from "./posterArt";

const INK_CLASSES: Readonly<Record<Ink, string>> = { a: "fill-ink-a", b: "fill-ink-b" };
const FLASH_CLASSES = "animate-flash fill-content motion-reduce:hidden";
/** The dots of the lead already have the color of the flash, so they flash by growing. */
const LEAD_FLASH_SCALE = 2;

/** Horizontally, everything sits at a percentage of the width, so the poster fills any screen. */
const toWidth = (steps: number) => `${(steps / STEP_COUNT) * 100}%`;
const toHeight = (units: number) => `${(units / POSTER_HEIGHT) * 100}%`;
const getCenter = (step: number) => toWidth(step + 0.5);

interface PrintedShapeProps {
  shape: PosterShape;
  className: string;
}

/** Its size follows the height of the poster, so steps spread or overlap but shapes are never distorted. */
const PrintedShape = ({ shape: { path, step, y, scale }, className }: PrintedShapeProps) => (
  <svg
    x={getCenter(step)}
    width={1}
    height="100%"
    viewBox={`0 0 1 ${POSTER_HEIGHT}`}
    overflow="visible"
    className={className}
  >
    <path d={path} transform={`translate(0 ${y}) scale(${scale})`} />
  </svg>
);

interface PrintedBarProps {
  bar: BassBar;
  className: string;
}

const PrintedBar = ({ bar: { step, y, height }, className }: PrintedBarProps) => (
  <rect
    x={toWidth(step)}
    y={toHeight(y)}
    width={toWidth(1)}
    height={toHeight(height)}
    className={className}
  />
);

interface LeadLineProps {
  dots: readonly PosterShape[];
}

/** Joins each note with the next one. Separate lines, because only they accept percentages. */
const LeadLine = ({ dots }: LeadLineProps) =>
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

interface FlashProps {
  shapes: readonly PosterShape[];
  bars: readonly BassBar[];
}

/** Lights up what is being heard. On its own, so the rest of the poster is not drawn at every step. */
const Flash = ({ shapes, bars }: FlashProps) => {
  const currentStep = useSequencerStore((state) => state.currentStep);

  return (
    <>
      {bars
        .filter(({ step }) => step === currentStep)
        .map((bar) => (
          <PrintedBar key={bar.step} bar={bar} className={FLASH_CLASSES} />
        ))}
      {shapes
        .filter(({ step }) => step === currentStep)
        .map((shape) => (
          <PrintedShape
            key={`${shape.trackId}-${shape.step}`}
            shape={shape}
            className={FLASH_CLASSES}
          />
        ))}
    </>
  );
};

/** Hidden from assistive technology, because the grid already holds the same information. */
export const Poster = (): ReactNode => {
  const pattern = useSequencerStore((state) => state.pattern);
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
