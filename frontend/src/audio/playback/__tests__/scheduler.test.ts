import { describe, expect, test } from "vitest";
import { createScheduler } from "@/audio/playback/scheduler";
import type { Timer } from "@/audio/types";

const TICK_SECONDS = 0.025;
/** At 100 BPM a sixteenth note lasts 150 ms. */
const TEMPO = 100;
const STEP_SECONDS = 0.15;
const START_DELAY = 0.05;

interface PlayedStep {
  step: number;
  time: number;
  /** When the scheduler handed the step over. */
  scheduledAt: number;
}

/** A scheduler whose clock and timer only move when the test says so. */
const setUp = () => {
  let now = 0;
  let tempo = TEMPO;
  let swing = 0;
  let onTick: (() => void) | undefined;
  const played: PlayedStep[] = [];

  const timer: Timer = {
    start: (callback) => {
      onTick = callback;
    },
    stop: () => {
      onTick = undefined;
    },
  };
  const scheduler = createScheduler({
    getTime: () => now,
    timer,
    getTempo: () => tempo,
    getSwing: () => swing,
    playStep: (step, time) => {
      played.push({ step, time, scheduledAt: now });
    },
  });

  /** Moves the clock and then wakes the timer once. */
  const wakeAfter = (seconds: number) => {
    now += seconds;
    onTick?.();
  };

  return {
    scheduler,
    played,
    wakeAfter,
    /** Lets time pass with the timer on schedule. */
    run: (seconds: number) => {
      const ticks = Math.round(seconds / TICK_SECONDS);
      Array.from({ length: ticks }).forEach(() => wakeAfter(TICK_SECONDS));
    },
    /** Moves the clock without waking the timer. */
    wait: (seconds: number) => {
      now += seconds;
    },
    setTempo: (value: number) => {
      tempo = value;
    },
    setSwing: (value: number) => {
      swing = value;
    },
  };
};

const getSteps = (played: PlayedStep[]) => played.map(({ step }) => step);

const getGaps = (played: PlayedStep[]) =>
  played.slice(1).map(({ time }, index) => time - (played[index]?.time ?? 0));

const expectEven = (played: PlayedStep[], seconds: number) =>
  getGaps(played).forEach((gap) => expect(gap).toBeCloseTo(seconds, 9));

describe("playing", () => {
  test("starts with the first step, slightly ahead of the clock", () => {
    const { scheduler, played } = setUp();
    scheduler.start();

    expect(played).toEqual([{ step: 0, time: START_DELAY, scheduledAt: 0 }]);
  });

  test("spaces steps evenly and loops after the last one", () => {
    const { scheduler, played, run } = setUp();
    scheduler.start();
    run(STEP_SECONDS * 17);

    expect(getSteps(played).slice(0, 18)).toEqual([...Array(16).keys(), 0, 1]);
    expectEven(played, STEP_SECONDS);
  });

  test("hands over each step before it is due, and at most 100 ms early", () => {
    const { scheduler, played, run } = setUp();
    scheduler.start();
    run(3);

    played.forEach(({ time, scheduledAt }) => {
      expect(time).toBeGreaterThan(scheduledAt);
      expect(time - scheduledAt).toBeLessThanOrEqual(0.1);
    });
  });

  test("ignores a second start", () => {
    const { scheduler, played, run } = setUp();
    scheduler.start();
    run(1);
    const before = [...played];
    scheduler.start();

    expect(played).toEqual(before);
  });
});

describe("an unreliable timer", () => {
  test("keeps exact times when the timer wakes irregularly", () => {
    const { scheduler, played, wakeAfter } = setUp();
    scheduler.start();
    const delays = [0.03, 0.09, 0.012, 0.075, 0.051, 0.088, 0.02, 0.09, 0.064, 0.09];
    [...delays, ...delays, ...delays].forEach(wakeAfter);

    expect(played.length).toBeGreaterThan(10);
    expect(getSteps(played)).toEqual(played.map((_, index) => index % 16));
    expectEven(played, STEP_SECONDS);
  });

  test("skips the steps missed during a freeze, and stays on the beat", () => {
    const { scheduler, played, run, wakeAfter } = setUp();
    scheduler.start();
    run(0.3);
    const beforeFreeze = played.length;
    wakeAfter(1);
    const resumed = played.slice(beforeFreeze);

    expect(resumed).toHaveLength(1);
    resumed.forEach(({ step, time, scheduledAt }) => {
      expect(time).toBeGreaterThanOrEqual(scheduledAt);
      expect(time).toBeCloseTo(START_DELAY + step * STEP_SECONDS, 9);
    });
  });
});

describe("changing the tempo", () => {
  test("changes the spacing without restarting the pattern", () => {
    const { scheduler, played, run, setTempo } = setUp();
    scheduler.start();
    run(0.6);
    const beforeChange = played.length;
    setTempo(TEMPO * 2);
    run(0.6);

    expect(getSteps(played)).toEqual(played.map((_, index) => index));
    expectEven(played.slice(0, beforeChange + 1), STEP_SECONDS);
    expectEven(played.slice(beforeChange), STEP_SECONDS / 2);
  });
});

describe("swing", () => {
  test("delays every second step by up to a third of a step", () => {
    const { scheduler, played, run, setSwing } = setUp();
    setSwing(1);
    scheduler.start();
    run(3);

    getGaps(played).forEach((gap, index) =>
      expect(gap).toBeCloseTo(STEP_SECONDS * (index % 2 === 0 ? 4 / 3 : 2 / 3), 9),
    );
  });

  test("changes while playing without moving the beat", () => {
    const { scheduler, played, run, setSwing } = setUp();
    scheduler.start();
    [0.5, 1, 0, 0.2, 0.8].forEach((swing) => {
      run(0.4);
      setSwing(swing);
    });
    run(0.4);
    const firstOfPairs = played.filter(({ step }) => step % 2 === 0);

    expect(getSteps(played)).toEqual(played.map((_, index) => index % 16));
    expectEven(firstOfPairs, STEP_SECONDS * 2);
  });

  test("still hands over each step before it is due, and at most 100 ms early", () => {
    const { scheduler, played, run, setTempo, setSwing } = setUp();
    setTempo(60);
    setSwing(1);
    scheduler.start();
    run(3);

    played.forEach(({ time, scheduledAt }) => {
      expect(time).toBeGreaterThan(scheduledAt);
      expect(time - scheduledAt).toBeLessThanOrEqual(0.1);
    });
  });

  test("stays on the beat after a freeze", () => {
    const { scheduler, played, run, wakeAfter, setSwing } = setUp();
    setSwing(1);
    scheduler.start();
    run(0.3);
    const beforeFreeze = played.length;
    wakeAfter(1);
    run(0.6);
    const resumed = played.slice(beforeFreeze);

    expect(resumed.length).toBeGreaterThan(2);
    resumed.forEach(({ step, time, scheduledAt }) => {
      const delay = step % 2 === 0 ? 0 : STEP_SECONDS / 3;
      expect(time).toBeGreaterThanOrEqual(scheduledAt);
      expect(time).toBeCloseTo(START_DELAY + step * STEP_SECONDS + delay, 9);
    });
  });

  test("reports the current step until the delayed one sounds", () => {
    const { scheduler, run, setSwing } = setUp();
    setSwing(1);
    scheduler.start();
    run(START_DELAY + STEP_SECONDS + TICK_SECONDS);
    expect(scheduler.getCurrentStep()).toBe(0);

    run(TICK_SECONDS * 2);
    expect(scheduler.getCurrentStep()).toBe(1);
  });
});

describe("stopping", () => {
  test("schedules nothing more, and starts again from the first step", () => {
    const { scheduler, played, run } = setUp();
    scheduler.start();
    run(0.5);
    scheduler.stop();
    const beforeStop = played.length;
    run(1);
    expect(played).toHaveLength(beforeStop);

    scheduler.start();
    expect(played.at(-1)?.step).toBe(0);
  });
});

describe("getCurrentStep", () => {
  test("follows the clock, not the moment a step is scheduled", () => {
    const { scheduler, wait } = setUp();
    scheduler.start();
    expect(scheduler.getCurrentStep()).toBeUndefined();

    wait(START_DELAY);
    expect(scheduler.getCurrentStep()).toBe(0);
  });

  test("reports each step while it lasts", () => {
    const { scheduler, run } = setUp();
    scheduler.start();
    run(START_DELAY + STEP_SECONDS * 5 + TICK_SECONDS);

    expect(scheduler.getCurrentStep()).toBe(5);
  });

  test("reports nothing once stopped", () => {
    const { scheduler, run } = setUp();
    scheduler.start();
    run(0.5);
    scheduler.stop();

    expect(scheduler.getCurrentStep()).toBeUndefined();
  });
});
