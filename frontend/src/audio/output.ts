import type { Kit, Tape } from "./kits";

/** Leaves headroom, because the compressor lets short peaks through. */
const MASTER_LEVEL = 0.82;
const CURVE_POINTS = 4097;
const HISS_CUTOFF_HERTZ = 3300;
/** With the depth of the lo-fi kit, it moves the pitch by less than 5 cents, too little to sound out of tune. */
const WOBBLE_HERTZ = 0.8;
/** The wobble makes this delay shorter and longer, so it has to be larger than its depth. */
const WOBBLE_DELAY_SECONDS = 0.001;
/** Short enough to feel instant, long enough not to click. */
const FADE_SECONDS = 0.01;

export interface Output {
  /** Where the drums go in. */
  input: AudioNode;
  /** Where bass and lead go in. */
  melodyInput: AudioNode;
  setKit: (kit: Kit) => void;
  /** Opens or closes the output, which also silences steps that are already scheduled. */
  setOpen: (isOpen: boolean) => void;
  /** The hiss of the tape is only heard while the pattern plays. */
  setPlaying: (isPlaying: boolean) => void;
}

/** Bends loud parts gently towards the maximum, as tape does. */
const createSaturationCurve = (drive: number) =>
  Float32Array.from({ length: CURVE_POINTS }, (_, index) => {
    const input = (index / (CURVE_POINTS - 1)) * 2 - 1;
    return Math.tanh(input * drive) / Math.tanh(drive);
  });

/** Everything after the instruments: the wear of the tape, a compressor and the master level. */
export const createOutput = (context: BaseAudioContext, noise: AudioBuffer): Output => {
  const input = context.createGain();
  const saturation = context.createWaveShaper();
  const cutoff = context.createBiquadFilter();
  const level = context.createGain();
  const melodyInput = context.createDelay();
  const melodyCutoff = context.createBiquadFilter();
  const wobble = context.createOscillator();
  const wobbleDepth = context.createGain();
  const hiss = context.createBufferSource();
  const hissCutoff = context.createBiquadFilter();
  const hissLevel = context.createGain();
  const compressor = context.createDynamicsCompressor();
  const master = context.createGain();

  let kit: Kit | undefined;
  let isPlaying = false;

  melodyInput.delayTime.value = WOBBLE_DELAY_SECONDS;
  wobble.frequency.value = WOBBLE_HERTZ;
  wobbleDepth.gain.value = 0;
  hiss.buffer = noise;
  hiss.loop = true;
  hissCutoff.frequency.value = HISS_CUTOFF_HERTZ;
  hissLevel.gain.value = 0;
  master.gain.value = MASTER_LEVEL;

  input.connect(saturation).connect(cutoff).connect(level).connect(compressor);
  melodyInput.connect(melodyCutoff).connect(compressor);
  wobble.connect(wobbleDepth).connect(melodyInput.delayTime);
  hiss.connect(hissCutoff).connect(hissLevel).connect(compressor);
  compressor.connect(master).connect(context.destination);
  hiss.start();
  wobble.start();

  const fade = (gain: AudioParam, value: number) => {
    gain.cancelScheduledValues(context.currentTime);
    gain.setTargetAtTime(value, context.currentTime, FADE_SECONDS);
  };

  const applyTape = (tape: Tape | undefined) => {
    saturation.curve = tape ? createSaturationCurve(tape.drive) : null;
    // Without tape, the filters stay open at the highest frequency there is.
    const highestHertz = context.sampleRate / 2;
    cutoff.frequency.value = tape?.cutoffHertz ?? highestHertz;
    melodyCutoff.frequency.value = tape?.melodyCutoffHertz ?? highestHertz;
    wobbleDepth.gain.value = tape?.wobbleSeconds ?? 0;
    input.gain.value = tape?.inputLevel ?? 1;
    level.gain.value = tape?.outputLevel ?? 1;
  };

  const updateHiss = () => fade(hissLevel.gain, isPlaying ? (kit?.tape?.hissLevel ?? 0) : 0);

  return {
    input,
    melodyInput,
    setKit: (nextKit) => {
      if (nextKit === kit) return;
      kit = nextKit;
      applyTape(kit.tape);
      updateHiss();
    },
    setOpen: (isOpen) => {
      if (!isOpen) {
        fade(master.gain, 0);
        return;
      }
      // At once, because a gradual opening would soften the attack of the first sound.
      master.gain.cancelScheduledValues(context.currentTime);
      master.gain.setValueAtTime(MASTER_LEVEL, context.currentTime);
    },
    setPlaying: (nextIsPlaying) => {
      isPlaying = nextIsPlaying;
      updateHiss();
    },
  };
};
