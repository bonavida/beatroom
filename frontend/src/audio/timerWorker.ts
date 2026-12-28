/** Far shorter than the scheduler's lookahead, so one late tick is not heard. */
const TICK_MILLISECONDS = 25;

// oxlint-disable-next-line unicorn/require-post-message-target-origin -- workers have no target origin
setInterval(() => self.postMessage(undefined), TICK_MILLISECONDS);
