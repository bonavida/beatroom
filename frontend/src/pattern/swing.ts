import { MAX_SWING_DELAY } from "./constants";

/** How late the second step of each pair is, as a share of a step without swing. */
export const getSwingDelay = (swing: number): number => swing * MAX_SWING_DELAY;
