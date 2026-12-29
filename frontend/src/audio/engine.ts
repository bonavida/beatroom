import type { Pattern } from "@/pattern/types";
import { KITS } from "@/audio/kits/kits";
import { getHits } from "@/audio/playback/hits";
import { getHertz, getNotes } from "@/audio/playback/notes";
import { createScheduler } from "@/audio/playback/scheduler";
import { createWorkerTimer } from "@/audio/playback/workerTimer";
import { createDrums, createNoise } from "@/audio/sound/drums";
import { createOutput } from "@/audio/sound/output";
import { createVoices } from "@/audio/sound/voices";
import type { AudioEngine } from "./types";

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
