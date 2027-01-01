import type { SoundPlayer } from "@/audio/types";

/** Plays one sound at a time as it is, without the volume of a track or the tape of a kit. */
export const createSoundPlayer = (): SoundPlayer => {
  let context: AudioContext | undefined;
  let stopCurrent: (() => void) | undefined;

  const stop = () => {
    stopCurrent?.();
    stopCurrent = undefined;
  };

  return {
    play: (sound, onEnd) => {
      stop();
      context ??= new AudioContext();
      void context.resume();

      const source = context.createBufferSource();
      source.buffer = sound;
      source.connect(context.destination);
      source.addEventListener("ended", onEnd);
      source.start();
      stopCurrent = () => {
        // Whoever stops it already knows, and may have started another.
        source.removeEventListener("ended", onEnd);
        source.stop();
      };
    },
    stop,
  };
};
