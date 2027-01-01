import { KITS } from "@/audio/kits/kits";
import { getHits } from "@/audio/playback/hits";
import { getNotes } from "@/audio/playback/notes";
import { createDrums, createNoise } from "@/audio/sound/drums";
import { createOutput } from "@/audio/sound/output";
import { createVoices } from "@/audio/sound/voices";
import type { Instruments } from "./types";

/** Everything that sounds. The same for what is heard and for a file, which only differ in their clock. */
export const createInstruments = (context: BaseAudioContext): Instruments => {
  const noise = createNoise(context);
  const output = createOutput(context, noise);
  const drums = createDrums(context, noise, output.input);
  const voices = createVoices(context, output.melodyInput);

  return {
    output,
    drums,
    voices,
    playStep: ({ pattern, getSound, step, time }) => {
      const kit = KITS[pattern.kit];
      output.setKit(kit);
      getHits(pattern, step).forEach((hit) =>
        drums.play({ ...hit, kit, sound: getSound(hit.trackId), time }),
      );
      getNotes(pattern, step).forEach((note) =>
        voices.play({ ...note, voice: kit.voices[note.trackId], time }),
      );
    },
  };
};
