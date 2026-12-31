import { KITS } from "@/audio/kits/kits";
import { getHits } from "@/audio/playback/hits";
import { getHertz, getNotes } from "@/audio/playback/notes";
import { createScheduler } from "@/audio/playback/scheduler";
import { createWorkerTimer } from "@/audio/playback/workerTimer";
import { createDrums, createNoise } from "@/audio/sound/drums";
import { createOutput } from "@/audio/sound/output";
import { createVoices } from "@/audio/sound/voices";
import type { AudioEngine, AudioEngineOptions } from "./types";

const createAudio = ({ getPattern, getSound }: AudioEngineOptions) => {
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
      getHits(pattern, step).forEach((hit) =>
        drums.play({ ...hit, kit, sound: getSound(hit.trackId), time }),
      );
      getNotes(pattern, step).forEach((note) =>
        voices.play({ ...note, voice: kit.voices[note.trackId], time }),
      );
    },
  });

  return { context, output, drums, voices, scheduler };
};

/** Asks for what it plays whenever it needs it, so nothing has to notify it of a change. */
export const createAudioEngine = (options: AudioEngineOptions): AudioEngine => {
  const { getPattern, getSound } = options;
  let audio: ReturnType<typeof createAudio> | undefined;

  const openAudio = () => {
    audio ??= createAudio(options);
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
      audio?.drums.stop();
      audio?.output.setPlaying(false);
      audio?.output.setOpen(false);
    },
    preview: (trackId) => {
      const { context, output, drums } = openAudio();
      const pattern = getPattern();
      const kit = KITS[pattern.kit];
      const strength = pattern.tracks[trackId].volume;
      output.setKit(kit);
      drums.play({
        kit,
        trackId,
        sound: getSound(trackId),
        strength,
        time: context.currentTime,
      });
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
