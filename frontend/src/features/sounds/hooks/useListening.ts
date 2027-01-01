import { useEffect, useState } from "react";
import { createSoundPlayer } from "@/audio/sound/player";

interface Listening {
  /** Which one is being heard. */
  playingId?: string;
  /** Plays a sound, or stops it if it is the one that is being heard. */
  toggle: (id: string, sound: AudioBuffer) => void;
  stop: () => void;
}

// Only one for the page, because browsers limit how many can be open.
const player = createSoundPlayer();

/** Plays sounds on their own, one at a time, until leaving. */
export const useListening = (): Listening => {
  const [playingId, setPlayingId] = useState<string>();

  useEffect(() => player.stop, []);

  const stop = () => {
    player.stop();
    setPlayingId(undefined);
  };

  return {
    playingId,
    toggle: (id, sound) => {
      if (id === playingId) {
        stop();
        return;
      }
      player.play(sound, () => setPlayingId(undefined));
      setPlayingId(id);
    },
    stop,
  };
};
