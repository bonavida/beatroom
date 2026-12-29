import type { ReactNode } from "react";

/**
 * The name of the app, with a "b" made of two shapes of the poster. The drawing is in thousandths of
 * an em and copies the size and position of that letter in Jost, so it lines up with the others.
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
        <path className="fill-ink-b" d="M0 0h187v781H0z" />
        <circle className="fill-ink-a mix-blend-multiply" cx="312" cy="547" r="250" />
      </svg>
      eatroom
    </span>
  </>
);
