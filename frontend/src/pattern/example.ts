import { MELODY_TRACK_IDS, TRACK_IDS } from "./constants";
import { createPattern } from "./createPattern";
import { setKit, setNotes, setSteps, setSwing } from "./editPattern";
import type { MelodyTrackId, Pattern, TrackId } from "./types";

const STEP_ON = "x";
const SILENT_STEP = "-";
const LIGHT_SWING = 0.2;

/** One character per step. The kick plays a tresillo: hits spaced 3, 3 and 2 steps. */
const EXAMPLE_STEPS: Readonly<Record<TrackId, string>> = {
  kick: "x--x--x-x--x--x-",
  snare: "----x-------x---",
  clap: "------------x---",
  closedHat: "x-x-x-x-x-x-x---",
  openHat: "--------------x-",
  lowTom: "---------------x",
};

/** One character per step: a row of the scale. The bass follows the kick, and the lead answers it. */
const EXAMPLE_NOTES: Readonly<Record<MelodyTrackId, string>> = {
  bass: "0--0--3-0--0-42-",
  lead: "----5-4---7-5---",
};

const parseSteps = (text: string) => [...text].map((character) => character === STEP_ON);

const parseNotes = (text: string) =>
  [...text].map((character) => (character === SILENT_STEP ? null : Number(character)));

/** The beat a first visit starts with, so pressing play is never silent. */
export const createExamplePattern = (): Pattern => {
  const drums = TRACK_IDS.reduce(
    (pattern, trackId) => setSteps(pattern, trackId, parseSteps(EXAMPLE_STEPS[trackId])),
    setSwing(setKit(createPattern(), "funk"), LIGHT_SWING),
  );
  return MELODY_TRACK_IDS.reduce(
    (pattern, trackId) => setNotes(pattern, trackId, parseNotes(EXAMPLE_NOTES[trackId])),
    drums,
  );
};
