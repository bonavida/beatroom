import { SOUND_SAMPLE_RATE } from "@/audio/constants";
import type { Cut, Samples } from "@/features/sounds/types";

/** Below this, nobody hears anything, and making it louder would only bring up noise. */
const SILENCE = 0.005;
/** Leaves some headroom, because the sound is mixed with the others. */
const LOUDEST = 0.9;
/** An end that is cut at once is heard as a click. */
const FADE_SECONDS = 0.005;

/** How far before the loudest moment its beginning can be. */
const ATTACK_SECONDS = 0.5;
const BLOCK_SECONDS = 0.01;
/** So many blocks without noise are a pause. */
const PAUSE_BLOCKS = 4;
const PAUSE_SHARE = 0.08;

export const getSeconds = (samples: Samples): number => samples.length / SOUND_SAMPLE_RATE;

/** Mixes all the channels into one. */
export const toSamples = (audio: AudioBuffer): Samples => {
  const channels = Array.from({ length: audio.numberOfChannels }, (_, channel) =>
    audio.getChannelData(channel),
  );
  const [first = new Float32Array()] = channels;
  if (channels.length === 1) return first;

  return first.map(
    (_, index) =>
      channels.reduce((sum, channel) => sum + (channel[index] ?? 0), 0) / channels.length,
  );
};

export const createSoundBuffer = (samples: Samples): AudioBuffer => {
  const buffer = new AudioBuffer({ length: samples.length, sampleRate: SOUND_SAMPLE_RATE });
  buffer.copyToChannel(samples, 0);
  return buffer;
};

const getPeak = (samples: Samples): number =>
  samples.reduce((peak, sample) => Math.max(peak, Math.abs(sample)), 0);

export const isSilent = (samples: Samples): boolean => getPeak(samples) < SILENCE;

/** How loud each of `count` parts of the same length is, from 0 to 1. */
export const getLevels = (samples: Samples, count: number): number[] => {
  const size = samples.length / count;
  return Array.from({ length: count }, (_, index) =>
    getPeak(samples.subarray(Math.floor(index * size), Math.ceil((index + 1) * size))),
  );
};

/** In seconds, when the loudest hit begins: after the last pause before it, if there is one. */
export const findLoudestHit = (samples: Samples): number => {
  const peak = getPeak(samples);
  const peakIndex = samples.findIndex((sample) => Math.abs(sample) === peak);
  const peakSecond = peakIndex / SOUND_SAMPLE_RATE;
  const attackSeconds = Math.min(ATTACK_SECONDS, peakSecond);
  const attack = samples.subarray(
    peakIndex - Math.round(attackSeconds * SOUND_SAMPLE_RATE),
    peakIndex,
  );
  const blockCount = Math.floor(attackSeconds / BLOCK_SECONDS);
  const levels = getLevels(attack, blockCount);
  const pauseEnd = levels.findLastIndex((_, index) => {
    const pause = levels.slice(Math.max(0, index + 1 - PAUSE_BLOCKS), index + 1);
    return pause.length === PAUSE_BLOCKS && pause.every((level) => level < peak * PAUSE_SHARE);
  });

  // Without a pause, such as in the middle of a song, just before the hit.
  const startBlock = pauseEnd < 0 ? blockCount - 1 : pauseEnd;
  return peakSecond - attackSeconds + Math.max(0, startBlock) * BLOCK_SECONDS;
};

/** The chosen part, as loud as it can be and with a soft end. */
export const cutSamples = (samples: Samples, { start, end }: Cut): Samples => {
  const part = samples.subarray(
    Math.round(start * SOUND_SAMPLE_RATE),
    Math.round(end * SOUND_SAMPLE_RATE),
  );
  const gain = LOUDEST / Math.max(getPeak(part), SILENCE);
  const fadeLength = FADE_SECONDS * SOUND_SAMPLE_RATE;
  return part.map(
    (sample, index) => sample * gain * Math.min(1, (part.length - 1 - index) / fadeLength),
  );
};
