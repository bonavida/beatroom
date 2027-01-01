import { SECONDS_PER_MINUTE, STEPS_PER_BEAT } from "@/audio/constants";
import type { ScheduledStep } from "@/audio/types";
import { STEP_COUNT } from "@/pattern/constants";
import { getSwingDelay } from "@/pattern/swing";
import type { Pattern } from "@/pattern/types";

/** Swing works in pairs: the first step stays in place and the second one comes late. */
const isSecondOfPair = (step: number) => step % 2 === 1;

/** Without swing, which moves steps but does not make the beat longer. */
export const getStepSeconds = (tempo: number): number =>
  SECONDS_PER_MINUTE / tempo / STEPS_PER_BEAT;

/** How much later than its place a step sounds, in seconds. */
export const getLateness = (
  step: number,
  { tempo, swing }: Pick<Pattern, "tempo" | "swing">,
): number => (isSecondOfPair(step) ? getSwingDelay(swing) * getStepSeconds(tempo) : 0);

/** Every step of a beat that plays several times in a row, with the second when it sounds. */
export const getTimeline = (
  pattern: Pick<Pattern, "tempo" | "swing">,
  rounds: number,
): readonly ScheduledStep[] =>
  Array.from({ length: rounds * STEP_COUNT }, (_, index) => {
    const step = index % STEP_COUNT;
    return { step, time: index * getStepSeconds(pattern.tempo) + getLateness(step, pattern) };
  });
