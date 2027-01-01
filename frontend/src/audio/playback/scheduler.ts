import { LOOKAHEAD_SECONDS, START_DELAY_SECONDS } from "@/audio/constants";
import type { ScheduledStep, Scheduler, SchedulerOptions } from "@/audio/types";
import { STEP_COUNT } from "@/pattern/constants";
import { getLateness, getStepSeconds } from "./timing";

/**
 * Plays steps in time although JavaScript timers are late. The timer only decides when to look ahead;
 * the audio clock decides when each step sounds.
 */
export const createScheduler = ({
  getTime,
  timer,
  getTempo,
  getSwing,
  playStep,
}: SchedulerOptions): Scheduler => {
  /** Counts steps of equal length. Swing is added on the way out, so it can never shift the beat. */
  let next: ScheduledStep = { step: 0, time: 0 };
  /** Steps already handed over with the time they sound, from the one being heard onwards. */
  let scheduled: readonly ScheduledStep[] = [];
  let isRunning = false;

  const advance = (count: number) => {
    next = {
      step: (next.step + count) % STEP_COUNT,
      time: next.time + count * getStepSeconds(getTempo()),
    };
  };

  const withSwing = ({ step, time }: ScheduledStep): ScheduledStep => ({
    step,
    time: time + getLateness(step, { tempo: getTempo(), swing: getSwing() }),
  });

  /** After a freeze, jumps to a step still ahead, so missed ones are not played in a burst. */
  const skipMissedSteps = (now: number) => {
    if (withSwing(next).time >= now) return;
    advance(Math.ceil((now - next.time) / getStepSeconds(getTempo())));
  };

  const forgetPastSteps = (now: number) => {
    const current = scheduled.findLastIndex(({ time }) => time <= now);
    scheduled = scheduled.slice(Math.max(0, current));
  };

  const tick = () => {
    const now = getTime();
    skipMissedSteps(now);
    forgetPastSteps(now);

    let upcoming = withSwing(next);
    while (upcoming.time < now + LOOKAHEAD_SECONDS) {
      playStep(upcoming.step, upcoming.time);
      scheduled = [...scheduled, upcoming];
      advance(1);
      upcoming = withSwing(next);
    }
  };

  return {
    start: () => {
      if (isRunning) return;
      isRunning = true;
      next = { step: 0, time: getTime() + START_DELAY_SECONDS };
      tick();
      timer.start(tick);
    },
    stop: () => {
      isRunning = false;
      scheduled = [];
      timer.stop();
    },
    getCurrentStep: () => {
      const now = getTime();
      return scheduled.findLast(({ time }) => time <= now)?.step;
    },
  };
};
