import type { ReactNode } from "react";
import { POSTER_HEIGHT } from "@/features/poster/constants";
import type { PosterShape } from "@/features/poster/types";
import { getCenter } from "@/features/poster/utils/position";

interface PrintedShapeProps {
  shape: PosterShape;
  className: string;
}

/**
 * Its size follows the height of the poster, so steps spread or overlap but shapes are never distorted.
 * The width only has to be larger than that of the box, which otherwise would limit the size.
 */
export const PrintedShape = ({
  shape: { path, step, y, scale },
  className,
}: PrintedShapeProps): ReactNode => (
  <svg
    x={getCenter(step)}
    width="100%"
    height="100%"
    viewBox={`0 0 1 ${POSTER_HEIGHT}`}
    preserveAspectRatio="xMinYMid"
    overflow="visible"
    className={className}
  >
    <path d={path} transform={`translate(0 ${y}) scale(${scale})`} />
  </svg>
);
