import type { ReactNode } from "react";
import { POSTER_HEIGHT } from "@/features/poster/constants";
import type { PosterShape } from "@/features/poster/types";
import { getCenter } from "@/features/poster/utils/position";

interface PrintedShapeProps {
  shape: PosterShape;
  className: string;
}

/** Its size follows the height of the poster, so steps spread or overlap but shapes are never distorted. */
export const PrintedShape = ({
  shape: { path, step, y, scale },
  className,
}: PrintedShapeProps): ReactNode => (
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
