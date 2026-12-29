import type { Timer } from "@/audio/types";

/**
 * Ticks from a worker, because browsers slow down the timers of a page in the background to one per
 * second or less, and the beat would break up.
 */
export const createWorkerTimer = (): Timer => {
  let worker: Worker | undefined;

  const stop = () => {
    worker?.terminate();
    worker = undefined;
  };

  return {
    start: (onTick) => {
      stop();
      worker = new Worker(new URL("./timerWorker.ts", import.meta.url), { type: "module" });
      worker.addEventListener("message", onTick);
    },
    stop,
  };
};
