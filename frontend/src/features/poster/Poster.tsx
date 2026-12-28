import type { ReactNode } from "react";
import { useSequencerStore } from "@/features/sequencer/store";
import { STEP_COUNT } from "@/pattern/pattern";
import { getPosterShapes, type Ink, POSTER_HEIGHT, type PosterShape } from "./posterArt";

const INK_CLASSES: Readonly<Record<Ink, string>> = { a: "fill-ink-a", b: "fill-ink-b" };

interface PrintedShapeProps {
  shape: PosterShape;
  className: string;
}

/**
 * Horizontally, a shape sits at a percentage of the width; its size follows the height. That way steps
 * spread or overlap to fill any width, and the shapes are never distorted.
 */
const PrintedShape = ({ shape: { path, step, y, scale }, className }: PrintedShapeProps) => (
  <svg
    x={`${((step + 0.5) / STEP_COUNT) * 100}%`}
    width={1}
    height="100%"
    viewBox={`0 0 1 ${POSTER_HEIGHT}`}
    overflow="visible"
    className={className}
  >
    <path d={path} transform={`translate(0 ${y}) scale(${scale})`} />
  </svg>
);

interface FlashProps {
  shapes: readonly PosterShape[];
}

/** Lights up what is being heard. On its own, so the rest of the poster is not drawn at every step. */
const Flash = ({ shapes }: FlashProps) => {
  const currentStep = useSequencerStore((state) => state.currentStep);

  return shapes
    .filter(({ step }) => step === currentStep)
    .map((shape) => (
      <PrintedShape
        key={`${shape.trackId}-${shape.step}`}
        shape={shape}
        className="animate-flash fill-content motion-reduce:hidden"
      />
    ));
};

/** Hidden from assistive technology, because the grid already holds the same information. */
export const Poster = (): ReactNode => {
  const pattern = useSequencerStore((state) => state.pattern);
  const shapes = getPosterShapes(pattern);

  return (
    <svg
      aria-hidden="true"
      data-testid="poster"
      className="isolate h-[clamp(6.25rem,18vw,12.5rem)] w-full"
    >
      {shapes.map((shape) => (
        <PrintedShape
          key={`${shape.trackId}-${shape.step}`}
          shape={shape}
          className={`mix-blend-multiply ${INK_CLASSES[shape.ink]}`}
        />
      ))}
      <Flash shapes={shapes} />
    </svg>
  );
};
