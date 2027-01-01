import type { ReactNode } from "react";
import { PLAY_ICON, STOP_ICON } from "./constants";

interface PlayIconProps {
  /** Then pressing it stops. */
  isPlaying: boolean;
}

export const PlayIcon = ({ isPlaying }: PlayIconProps): ReactNode => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0 fill-current">
    <path d={isPlaying ? STOP_ICON : PLAY_ICON} />
  </svg>
);
