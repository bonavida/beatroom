/** At this delay the first step of a pair lasts twice as long as the second: the feel of a shuffle. */
const MAX_DELAY = 1 / 3;

/** How late the second step of each pair is, as a share of a step without swing. */
export const getSwingDelay = (swing: number): number => swing * MAX_DELAY;
