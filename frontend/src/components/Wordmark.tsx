import type { ReactNode } from "react";
import { WORDMARK } from "./constants";

const { bar, circle } = WORDMARK;

/**
 * The name of the app, with a "b" made of two shapes of the poster.
 * It can overflow because browsers round its box to whole pixels, which would cut the circle off.
 */
export const Wordmark = (): ReactNode => (
  <>
    <span className="sr-only">beatroom</span>
    <span aria-hidden="true">
      <svg
        viewBox="0 0 562 797"
        className="isolate ml-[0.047em] inline-block h-[0.797em] w-[0.562em] overflow-visible align-[-0.016em]"
      >
        <path className="fill-ink-b" d={`M0 0h${bar.width}v${bar.height}H0z`} />
        <circle
          className="fill-ink-a mix-blend-multiply"
          cx={circle.x}
          cy={circle.y}
          r={circle.radius}
        />
      </svg>
      eatroom
    </span>
  </>
);
