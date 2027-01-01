/** The loudest moment of some audio, from 0 to 1. */
export const getPeak = (samples: Float32Array): number =>
  samples.reduce((peak, sample) => Math.max(peak, Math.abs(sample)), 0);
