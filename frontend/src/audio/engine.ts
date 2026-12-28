import type { MelodyTrackId, Pattern, TrackId } from "@/pattern/pattern";
import { createDrums, createNoise } from "./drums";
import { getHits } from "./hits";
import { KITS } from "./kits";
import { getHertz, getNotes } from "./notes";
import { createOutput } from "./output";
import { createScheduler } from "./scheduler";
import { createVoices } from "./voices";
import { createWorkerTimer } from "./workerTimer";

export interface AudioEngine {
  /** Has to be called from a click or a key press, because browsers block sound before one. */
  start: () => void;
  stop: () => void;
  /** Plays the sound of a track once, for example when one of its steps is turned on. */
  preview: (trackId: TrackId) => void;
  /** Plays a note once, given by its row in the scale. */
  previewNote: (trackId: MelodyTrackId, note: number) => void;
  /** The step being heard now, or `undefined` while stopped. */
  getCurrentStep: () => number | undefined;
}

const createAudio = (getPattern: () => Pattern) => {
  const context = new AudioContext();
  const noise = createNoise(context);
  const output = createOutput(context, noise);
  const drums = createDrums(context, noise, output.input);
  const voices = createVoices(context, output.melodyInput);

  const scheduler = createScheduler({
    getTime: () => context.currentTime,
    timer: createWorkerTimer(),
    getTempo: () => getPattern().tempo,
    getSwing: () => getPattern().swing,
    playStep: (step, time) => {
      const pattern = getPattern();
      const kit = KITS[pattern.kit];
      output.setKit(kit);
      getHits(pattern, step).forEach((hit) => drums.play({ ...hit, kit, time }));
      getNotes(pattern, step).forEach((note) =>
        voices.play({ ...note, voice: kit.voices[note.trackId], time }),
      );
    },
  });

  return { context, output, drums, voices, scheduler };
};

/**
 * Plays the pattern returned by `getPattern`, which is read again for every step. An edit is heard at
 * most one lookahead later, and nothing has to notify the engine.
 */
export const createAudioEngine = (getPattern: () => Pattern): AudioEngine => {
  let audio: ReturnType<typeof createAudio> | undefined;

  const openAudio = () => {
    audio ??= createAudio(getPattern);
    void audio.context.resume();
    audio.output.setOpen(true);
    return audio;
  };

  return {
    start: () => {
      const { output, scheduler } = openAudio();
      output.setPlaying(true);
      scheduler.start();
    },
    stop: () => {
      audio?.scheduler.stop();
      audio?.output.setPlaying(false);
      audio?.output.setOpen(false);
    },
    preview: (trackId) => {
      const { context, output, drums } = openAudio();
      const pattern = getPattern();
      const kit = KITS[pattern.kit];
      const strength = pattern.tracks[trackId].volume;
      output.setKit(kit);
      drums.play({ kit, trackId, strength, time: context.currentTime });
    },
    previewNote: (trackId, note) => {
      const { context, output, voices } = openAudio();
      const { kit: kitId, scale, melody } = getPattern();
      const kit = KITS[kitId];
      output.setKit(kit);
      voices.play({
        trackId,
        voice: kit.voices[trackId],
        hertz: getHertz(trackId, scale, note),
        strength: melody[trackId].volume,
        time: context.currentTime,
      });
    },
    getCurrentStep: () => audio?.scheduler.getCurrentStep(),
  };
};
