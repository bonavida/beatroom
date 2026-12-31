import type { Drums, Layer, NoiseLayer, ToneLayer } from "@/audio/types";
import type { TrackId } from "@/pattern/types";

const NOISE_SECONDS = 2;
/** Exponential fades cannot reach zero, so they end at a level nobody hears. */
const SILENCE = 0.001;
/** The pitch of a drum drops at the beginning of its sound. */
const PITCH_DROP_SHARE = 0.35;
const CHOKE_SECONDS = 0.008;
/** The output is closed by then, so the cut is not heard, and playing again has not started yet. */
const STOP_SECONDS = 0.05;

/** Also used for the hiss of the tape. */
export const createNoise = (context: BaseAudioContext): AudioBuffer => {
  const length = context.sampleRate * NOISE_SECONDS;
  const buffer = context.createBuffer(1, length, context.sampleRate);
  buffer.copyToChannel(
    Float32Array.from({ length }, () => Math.random() * 2 - 1),
    0,
  );
  return buffer;
};

/** Synthesizes the sounds of a kit. Every node stops by itself, so the browser can free it. */
export const createDrums = (
  context: BaseAudioContext,
  noise: AudioBuffer,
  destination: AudioNode,
): Drums => {
  /** What the next hit of a track may have to cut. The sounds of the kits are short, but for one. */
  const ringing = new Map<TrackId, GainNode>();
  const playing = new Set<AudioBufferSourceNode>();

  const createFade = ({ level, duration }: Layer, time: number) => {
    const fade = context.createGain();
    fade.gain.setValueAtTime(level, time);
    fade.gain.exponentialRampToValueAtTime(SILENCE, time + duration);
    return fade;
  };

  const playTone = (layer: ToneLayer, time: number, output: AudioNode) => {
    const oscillator = context.createOscillator();
    oscillator.type = layer.wave;
    oscillator.frequency.setValueAtTime(layer.fromHertz, time);
    oscillator.frequency.exponentialRampToValueAtTime(
      layer.toHertz,
      time + layer.duration * PITCH_DROP_SHARE,
    );
    oscillator.connect(createFade(layer, time)).connect(output);
    oscillator.start(time);
    oscillator.stop(time + layer.duration);
  };

  const playNoise = (layer: NoiseLayer, time: number, output: AudioNode) => {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    source.buffer = noise;
    filter.type = layer.filter;
    filter.frequency.value = layer.filterHertz;
    source.connect(filter).connect(createFade(layer, time)).connect(output);
    // Starting somewhere else each time keeps repeated hits from sounding identical.
    source.start(time, Math.random() * (NOISE_SECONDS - layer.duration));
    source.stop(time + layer.duration);
  };

  const playSound = (sound: AudioBuffer, time: number, output: AudioNode) => {
    const source = context.createBufferSource();
    source.buffer = sound;
    source.connect(output);
    source.addEventListener("ended", () => playing.delete(source));
    source.start(time);
    playing.add(source);
  };

  const cut = (trackId: TrackId, time: number) => {
    ringing.get(trackId)?.gain.setTargetAtTime(0, time, CHOKE_SECONDS);
    ringing.delete(trackId);
  };

  return {
    play: ({ kit, trackId, sound, strength, time }) => {
      const output = context.createGain();
      output.gain.setValueAtTime(strength, time);
      output.connect(destination);

      cut(trackId, time);
      // On a real kit both hats are the same pair of cymbals, so closing them ends the open sound.
      if (trackId === "closedHat") cut("openHat", time);
      if (sound || trackId === "openHat") ringing.set(trackId, output);

      if (sound) {
        playSound(sound, time, output);
        return;
      }

      kit.sounds[trackId].forEach((layer) => {
        const layerTime = time + (layer.delay ?? 0);
        if (layer.kind === "tone") {
          playTone(layer, layerTime, output);
          return;
        }
        playNoise(layer, layerTime, output);
      });
    },
    stop: () => playing.forEach((source) => source.stop(context.currentTime + STOP_SECONDS)),
  };
};
