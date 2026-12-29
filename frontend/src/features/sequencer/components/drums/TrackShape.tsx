import type { ReactNode } from "react";
import { TRACK_SHAPES } from "@/features/sequencer/constants";
import type { TrackId } from "@/pattern/pattern";

interface TrackShapeProps {
  trackId: TrackId;
}

export const TrackShape = ({ trackId }: TrackShapeProps): ReactNode => (
  <svg
    viewBox="0 0 32 32"
    aria-hidden="true"
    className={`h-6.5 w-full max-w-6.5 ${TRACK_SHAPES[trackId].ink}`}
  >
    <path d={TRACK_SHAPES[trackId].path} />
  </svg>
);
