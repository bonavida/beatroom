import type { ReactNode } from "react";
import { MARKS } from "./constants";

interface PersonMarkProps {
  mark: number;
  /** Its size. */
  className: string;
}

/** Color and shape, so people never differ only by color. Their name has to be somewhere else as text. */
export const PersonMark = ({ mark, className }: PersonMarkProps): ReactNode => {
  const art = MARKS[mark];

  return (
    <span
      aria-hidden="true"
      className={`motion-safe:animate-arrive grid shrink-0 place-items-center ${art?.background} ${className}`}
    >
      <svg viewBox="0 0 32 32" className="fill-empty size-[68%]">
        <path d={art?.path} />
      </svg>
    </span>
  );
};
