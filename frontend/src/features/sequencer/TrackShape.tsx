import type { ReactNode } from "react";
import type { TrackId } from "@/pattern/pattern";

interface Shape {
  /** SVG path in a square of 32 units. */
  path: string;
  ink: string;
}

/** Each instrument has its own shape, so tracks never differ only by color. */
const SHAPES: Readonly<Record<TrackId, Shape>> = {
  kick: { path: "M2 16a14 14 0 1 1 28 0a14 14 0 0 1-28 0z", ink: "fill-ink-a" },
  snare: { path: "M10 1h12v30h-12z", ink: "fill-ink-b" },
  clap: { path: "M2 15a14 14 0 0 1 28 0zM2 31a14 14 0 0 1 28 0z", ink: "fill-ink-b" },
  closedHat: { path: "M12 1h8v8h-8zM12 12h8v8h-8zM12 23h8v8h-8z", ink: "fill-ink-a" },
  openHat: {
    path: "M2 16a14 14 0 1 1 28 0a14 14 0 0 1-28 0zM8 16a8 8 0 1 0 16 0a8 8 0 0 0-16 0z",
    ink: "fill-ink-a",
  },
  lowTom: { path: "M1 24a15 15 0 0 1 30 0z", ink: "fill-ink-b" },
};

interface TrackShapeProps {
  trackId: TrackId;
}

export const TrackShape = ({ trackId }: TrackShapeProps): ReactNode => (
  <svg
    viewBox="0 0 32 32"
    aria-hidden="true"
    className={`h-6.5 w-full max-w-6.5 ${SHAPES[trackId].ink}`}
  >
    <path d={SHAPES[trackId].path} />
  </svg>
);
