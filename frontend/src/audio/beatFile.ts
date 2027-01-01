import { STEP_COUNT } from "@/pattern/constants";
import type { Pattern } from "@/pattern/types";
import {
  FILE_FADE_SECONDS,
  FILE_ROUNDS,
  FILE_TAIL_SECONDS,
  LOOKAHEAD_SECONDS,
  SOUND_SAMPLE_RATE,
} from "./constants";
import { createInstruments } from "./instruments";
import { getStepSeconds, getTimeline } from "./playback/timing";
import { createWav } from "./sound/wav";
import type { AudioEngineOptions, ScheduledStep } from "./types";

/** How long the file of a beat is. */
export const getFileSeconds = ({ tempo }: Pattern): number =>
  FILE_ROUNDS * STEP_COUNT * getStepSeconds(tempo) + FILE_TAIL_SECONDS;

/**
 * Hands over the steps of each round just before it starts. Browsers go through every sound that is
 * waiting at every moment, so a full beat takes several times longer with all of them from the beginning.
 */
const inBatches = (
  context: OfflineAudioContext,
  timeline: readonly ScheduledStep[],
  play: (step: ScheduledStep) => void,
) =>
  Array.from({ length: timeline.length / STEP_COUNT }, (_, round) =>
    timeline.slice(round * STEP_COUNT, (round + 1) * STEP_COUNT),
  ).forEach((steps, round) => {
    const start = (steps[0]?.time ?? 0) - LOOKAHEAD_SECONDS;
    // Firefox cannot pause, but it is fast enough without it.
    if (round === 0 || !("suspend" in context)) {
      steps.forEach(play);
      return;
    }
    void context.suspend(start).then(() => {
      steps.forEach(play);
      return context.resume();
    });
  });

/** The beat as a WAV file. It is played on a clock that goes as fast as the device can. */
export const createBeatFile = async (
  pattern: Pattern,
  getSound: AudioEngineOptions["getSound"],
): Promise<Blob> => {
  const length = Math.ceil(getFileSeconds(pattern) * SOUND_SAMPLE_RATE);
  const context = new OfflineAudioContext(1, length, SOUND_SAMPLE_RATE);
  const { output, playStep } = createInstruments(context);

  output.setPlaying(true);
  inBatches(context, getTimeline(pattern, FILE_ROUNDS), ({ step, time }) =>
    playStep({ pattern, getSound, step, time }),
  );
  const samples = (await context.startRendering()).getChannelData(0);

  // The hiss of the tape does not end by itself.
  const fadeLength = FILE_FADE_SECONDS * SOUND_SAMPLE_RATE;
  const faded = samples.map(
    (sample, index) => sample * Math.min(1, (length - 1 - index) / fadeLength),
  );
  return new Blob([createWav(faded)], { type: "audio/wav" });
};
