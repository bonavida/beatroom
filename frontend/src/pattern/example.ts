import { createPattern, type Pattern, setKit, setSteps, TRACK_IDS, type TrackId } from "./pattern";

const STEP_ON = "x";

/** One character per step. The kick plays a tresillo: hits spaced 3, 3 and 2 steps. */
const EXAMPLE_STEPS: Record<TrackId, string> = {
  kick: "x--x--x-x--x--x-",
  snare: "----x-------x---",
  clap: "------------x---",
  closedHat: "x-x-x-x-x-x-x---",
  openHat: "--------------x-",
  lowTom: "---------------x",
};

const parseSteps = (text: string) => [...text].map((character) => character === STEP_ON);

/** The beat a first visit starts with, so pressing play is never silent. */
export const createExamplePattern = (): Pattern =>
  TRACK_IDS.reduce(
    (pattern, trackId) => setSteps(pattern, trackId, parseSteps(EXAMPLE_STEPS[trackId])),
    setKit(createPattern(), "funk"),
  );
