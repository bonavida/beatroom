import { SECOND_HALF_START } from "@/features/sequencer/constants";
import type { Half } from "@/features/sequencer/types";
import { getSwingDelay } from "@/pattern/swing";

/** Columns for the steps of a beat. Their width is how long each step lasts, so swing can be seen. */
export const getBeatColumns = (swing: number): string => {
  const delay = getSwingDelay(swing);
  return `repeat(2, minmax(0, ${1 + delay}fr) minmax(0, ${1 - delay}fr))`;
};

export const getHalf = (step: number): Half => (step < SECOND_HALF_START ? "first" : "second");
