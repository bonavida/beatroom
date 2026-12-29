import type { ReactNode } from "react";
import type { BassBar } from "@/features/poster/types";
import { toHeight, toWidth } from "@/features/poster/utils/position";

interface PrintedBarProps {
  bar: BassBar;
  className: string;
}

export const PrintedBar = ({ bar: { step, y, height }, className }: PrintedBarProps): ReactNode => (
  <rect
    x={toWidth(step)}
    y={toHeight(y)}
    width={toWidth(1)}
    height={toHeight(height)}
    className={className}
  />
);
