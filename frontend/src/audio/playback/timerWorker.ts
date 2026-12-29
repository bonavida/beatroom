import { TICK_MILLISECONDS } from "@/audio/constants";

// oxlint-disable-next-line unicorn/require-post-message-target-origin -- workers have no target origin
setInterval(() => self.postMessage(undefined), TICK_MILLISECONDS);
