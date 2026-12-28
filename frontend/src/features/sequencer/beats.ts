import { getSwingDelay } from "@/pattern/swing";

/** The steps of each beat. */
export const BEATS = [
  [0, 1, 2, 3],
  [4, 5, 6, 7],
  [8, 9, 10, 11],
  [12, 13, 14, 15],
] as const;

/** Columns for the steps of a beat. Their width is how long each step lasts, so swing can be seen. */
export const getBeatColumns = (swing: number): string => {
  const delay = getSwingDelay(swing);
  return `repeat(2, minmax(0, ${1 + delay}fr) minmax(0, ${1 - delay}fr))`;
};
