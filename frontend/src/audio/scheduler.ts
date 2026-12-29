import { STEP_COUNT } from "@/pattern/constants";
import { getSwingDelay } from "@/pattern/swing";

/** How far ahead steps are handed to the audio clock. It has to outlast a late timer. */
const LOOKAHEAD_SECONDS = 0.1;
/** Gives the first step time to be scheduled before it is due. */
const START_DELAY_SECONDS = 0.05;
const SECONDS_PER_MINUTE = 60;
const STEPS_PER_BEAT = 4;

/** Calls back often enough to refill the lookahead. It does not need to be precise. */
export interface Timer {
  start: (onTick: () => void) => void;
  stop: () => void;
}

export interface SchedulerOptions {
  /** Current time of the audio clock, in seconds. */
  getTime: () => number;
  timer: Timer;
  /** Beats per minute, read again for every step. */
  getTempo: () => number;
  /** From 0 to 1, read again for every step. */
  getSwing: () => number;
  /** Receives each step before it is due, with the exact time it has to sound. */
  playStep: (step: number, time: number) => void;
}

export interface Scheduler {
  start: () => void;
  stop: () => void;
  /** The step being heard now, or `undefined` while nothing is playing. */
  getCurrentStep: () => number | undefined;
}

interface ScheduledStep {
  readonly step: number;
  readonly time: number;
}

/** Swing works in pairs: the first step stays in place and the second one comes late. */
const isSecondOfPair = (step: number) => step % 2 === 1;

const getStepSeconds = (tempo: number) => SECONDS_PER_MINUTE / tempo / STEPS_PER_BEAT;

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
    time: isSecondOfPair(step)
      ? time + getSwingDelay(getSwing()) * getStepSeconds(getTempo())
      : time,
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
