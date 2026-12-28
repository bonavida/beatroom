import type { MelodyTrackId } from "@/pattern/pattern";
import type { Voice } from "./kits";
import type { Note } from "./notes";

/** Exponential ramps cannot start or end at zero, so they use a level nobody hears. */
const SILENCE = 0.0001;
/** Fast enough to feel instant, slow enough not to click. */
const ATTACK_SECONDS = 0.006;
const CUT_OFF_SECONDS = 0.01;

export interface PlayNoteOptions extends Note {
  voice: Voice;
  /** When it sounds, on the clock of the audio context. */
  time: number;
}

export interface Voices {
  play: (options: PlayNoteOptions) => void;
}

const getDuration = ({ partials }: Voice) => Math.max(...partials.map(({ duration }) => duration));

/** Plays bass and lead. Every node stops by itself, so the browser can free it. */
export const createVoices = (context: BaseAudioContext, destination: AudioNode): Voices => {
  const ringing = new Map<MelodyTrackId, GainNode>();

  /** Each track is a single voice, like a bass player who has only one string. */
  const cutOff = (trackId: MelodyTrackId, time: number) =>
    ringing.get(trackId)?.gain.setTargetAtTime(0, time, CUT_OFF_SECONDS);

  const createFilter = (voice: Voice, time: number) => {
    const filter = context.createBiquadFilter();
    filter.frequency.setValueAtTime(voice.filter.fromHertz, time);
    filter.frequency.exponentialRampToValueAtTime(voice.filter.toHertz, time + getDuration(voice));
    filter.Q.value = voice.filter.resonance;
    return filter;
  };

  return {
    play: ({ trackId, voice, hertz, strength, time }) => {
      const output = context.createGain();
      const filter = createFilter(voice, time);
      output.gain.setValueAtTime(strength * voice.level, time);
      filter.connect(output).connect(destination);

      cutOff(trackId, time);
      ringing.set(trackId, output);

      voice.partials.forEach(({ wave, multiple, level, duration }) => {
        const oscillator = context.createOscillator();
        const envelope = context.createGain();
        oscillator.type = wave;
        oscillator.frequency.value = hertz * multiple;
        envelope.gain.setValueAtTime(SILENCE, time);
        envelope.gain.linearRampToValueAtTime(level, time + ATTACK_SECONDS);
        envelope.gain.exponentialRampToValueAtTime(SILENCE, time + duration);
        oscillator.connect(envelope).connect(filter);
        oscillator.start(time);
        oscillator.stop(time + duration);
      });
    },
  };
};
