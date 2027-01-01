import type { Point } from "@/features/sequencer/types";

/** Less than the smallest step and the space around it. */
const POINT_DISTANCE = 8;

/** The points that a pointer went through, because a fast one only tells about some of them. */
export const getPath = (from: Point, to: Point): readonly Point[] => {
  const count = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / POINT_DISTANCE);

  return Array.from({ length: count }, (_, index) => {
    const share = (index + 1) / count;
    return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
  });
};
