import type { ReactNode } from "react";
import type { Pattern } from "@/pattern/types";
import { Poster } from "./Poster";

interface TallPosterProps {
  pattern: Pattern;
  /** Its size. */
  className: string;
}

/** For tall spaces: the first half of the beat above the second one, like the grid on a phone. */
export const TallPoster = ({ pattern, className }: TallPosterProps): ReactNode => (
  <div className={`grid grid-rows-2 overflow-hidden ${className}`}>
    <div className="overflow-hidden">
      <Poster pattern={pattern} className="h-full w-[200%]" />
    </div>
    <div className="overflow-hidden">
      <Poster pattern={pattern} className="-ml-[100%] h-full w-[200%]" />
    </div>
  </div>
);
