import type { ReactNode } from "react";

interface MuteIconProps {
  isMuted: boolean;
}

export const MuteIcon = ({ isMuted }: MuteIconProps): ReactNode => (
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    className="size-5.5 fill-none stroke-current stroke-[2.4] [stroke-linecap:round] [stroke-linejoin:round]"
  >
    <path className="fill-current" d="M4 9v6h4l5 4V5L8 9z" />
    <path d={isMuted ? "M17 9.5l5 5m0-5l-5 5" : "M17 8.5a5 5 0 0 1 0 7"} />
  </svg>
);
