import type { KitId, TrackId } from "@/pattern/pattern";

interface LayerTiming {
  /** Loudness of this layer within its sound. */
  readonly level: number;
  /** How long it takes to fade out, in seconds. */
  readonly duration: number;
  /** Seconds after the start of the sound. */
  readonly delay?: number;
}

/** An oscillator whose pitch drops quickly: the body of a drum. */
export interface ToneLayer extends LayerTiming {
  readonly kind: "tone";
  readonly wave: OscillatorType;
  readonly fromHertz: number;
  readonly toHertz: number;
}

/** Filtered white noise: the rattle of a snare, or the metal of a hat. */
export interface NoiseLayer extends LayerTiming {
  readonly kind: "noise";
  readonly filter: BiquadFilterType;
  readonly filterHertz: number;
}

export type Layer = ToneLayer | NoiseLayer;

/** The wear of an old cassette, applied to the whole kit. */
export interface Tape {
  /** How hard hits push into saturation, which rounds them and brings out their body. */
  readonly drive: number;
  readonly inputLevel: number;
  /** Makes up for the loudness that saturation adds. */
  readonly outputLevel: number;
  readonly cutoffHertz: number;
  readonly hissLevel: number;
}

export interface Kit {
  readonly sounds: Readonly<Record<TrackId, readonly Layer[]>>;
  /** Strength of each of the four steps of a beat. Uneven strengths sound less like a machine. */
  readonly accents: readonly [number, number, number, number];
  readonly tape?: Tape;
}

const EVEN_ACCENTS = [1, 1, 1, 1] as const;

/** Several people never clap at the same instant, so a clap is three bursts in a row. */
const createClap = (filterHertz: number, tailSeconds: number): readonly Layer[] => {
  const burst = { kind: "noise", filter: "bandpass", filterHertz, level: 0.8 } as const;

  return [
    { ...burst, duration: 0.02 },
    { ...burst, duration: 0.02, delay: 0.012 },
    { ...burst, duration: tailSeconds, delay: 0.026 },
  ];
};

const createHat = (filterHertz: number, duration: number): readonly Layer[] => [
  { kind: "noise", filter: "highpass", filterHertz, level: 0.3, duration },
];

const createDrum = (fromHertz: number, toHertz: number, duration: number): ToneLayer => ({
  kind: "tone",
  wave: "sine",
  fromHertz,
  toHertz,
  level: 1,
  duration,
});

export const KITS: Readonly<Record<KitId, Kit>> = {
  /** Round and long, like the drum machines of the eighties. */
  classic: {
    sounds: {
      kick: [createDrum(150, 44, 0.6)],
      snare: [
        { kind: "noise", filter: "highpass", filterHertz: 1500, level: 0.6, duration: 0.2 },
        { ...createDrum(220, 160, 0.12), wave: "triangle", level: 0.5 },
      ],
      clap: createClap(1500, 0.2),
      closedHat: createHat(8000, 0.05),
      openHat: createHat(7500, 0.4),
      lowTom: [{ ...createDrum(150, 82, 0.42), level: 0.9 }],
    },
    accents: EVEN_ACCENTS,
  },
  /** Short and dry, like a drummer in a small room. */
  funk: {
    sounds: {
      kick: [
        createDrum(135, 60, 0.17),
        { kind: "noise", filter: "highpass", filterHertz: 2500, level: 0.35, duration: 0.015 },
      ],
      snare: [
        { kind: "noise", filter: "highpass", filterHertz: 900, level: 0.65, duration: 0.13 },
        { ...createDrum(205, 185, 0.12), wave: "triangle", level: 0.75 },
      ],
      clap: createClap(2000, 0.09),
      closedHat: createHat(6500, 0.032),
      openHat: createHat(6000, 0.2),
      lowTom: [{ ...createDrum(200, 135, 0.2), level: 0.9 }],
    },
    accents: EVEN_ACCENTS,
  },
  /** Worn tape. The snare is slightly late on purpose, for a relaxed feel. */
  lofi: {
    sounds: {
      kick: [createDrum(92, 40, 0.55)],
      snare: [
        {
          kind: "noise",
          filter: "lowpass",
          filterHertz: 2400,
          level: 1.1,
          duration: 0.24,
          delay: 0.012,
        },
        { ...createDrum(170, 130, 0.12), wave: "triangle", level: 0.5, delay: 0.012 },
      ],
      clap: createClap(900, 0.18),
      closedHat: createHat(4200, 0.05),
      openHat: createHat(3800, 0.3),
      lowTom: [{ ...createDrum(104, 58, 0.45), level: 0.9 }],
    },
    accents: [1, 0.5, 0.8, 0.6],
    tape: {
      drive: 3.2,
      inputLevel: 0.62,
      outputLevel: 0.58,
      cutoffHertz: 3000,
      hissLevel: 0.02,
    },
  },
};
