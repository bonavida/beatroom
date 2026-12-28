import { createPattern, type Pattern, toggleStep, TRACK_IDS, type TrackId } from "./pattern";

/** `x` is on and `-` is off. The kick plays a tresillo: hits spaced 3, 3 and 2 steps. */
const EXAMPLE_STEPS: Record<TrackId, string> = {
  kick: "x--x--x-x--x--x-",
  snare: "----x-------x---",
  clap: "------------x---",
  closedHat: "x-x-x-x-x-x-x---",
  openHat: "--------------x-",
  lowTom: "---------------x",
};

/** The beat a first visit starts with, so pressing play is never silent. */
export function createExamplePattern(): Pattern {
  let pattern = createPattern();
  for (const trackId of TRACK_IDS) {
    for (const [step, symbol] of [...EXAMPLE_STEPS[trackId]].entries()) {
      if (symbol === "x") pattern = toggleStep(pattern, trackId, step);
    }
  }
  return pattern;
}
