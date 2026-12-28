import type { KitId, MelodyTrackId, TrackId } from "@/pattern/pattern";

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

/** One of the oscillators that sound together in a note. */
interface Partial {
  readonly wave: OscillatorType;
  /** Of the frequency of the note. Whole numbers keep every partial in tune with it. */
  readonly multiple: number;
  readonly level: number;
  /** How long it takes to fade out, in seconds. */
  readonly duration: number;
}

/** How bass or lead sounds in a kit. */
export interface Voice {
  readonly level: number;
  readonly partials: readonly Partial[];
  /** Closes as the note fades, as a plucked string loses its brightness. */
  readonly filter: {
    readonly fromHertz: number;
    readonly toHertz: number;
    readonly resonance: number;
  };
}

/** The wear of an old cassette, applied to the whole kit. */
export interface Tape {
  /** How hard hits push into saturation, which rounds them and brings out their body. */
  readonly drive: number;
  readonly inputLevel: number;
  /** Makes up for the loudness that saturation adds. */
  readonly outputLevel: number;
  readonly cutoffHertz: number;
  /** Bass and lead skip the saturation, which would blur their pitch, and keep more of their highs. */
  readonly melodyCutoffHertz: number;
  /** How far the speed of the tape moves the melody back and forth, in seconds. */
  readonly wobbleSeconds: number;
  readonly hissLevel: number;
}

export interface Kit {
  readonly sounds: Readonly<Record<TrackId, readonly Layer[]>>;
  readonly voices: Readonly<Record<MelodyTrackId, Voice>>;
  /** Strength of each of the four steps of a beat. Uneven strengths sound less like a machine. */
  readonly accents: readonly [number, number, number, number];
  readonly tape?: Tape;
}

const EVEN_ACCENTS = [1, 1, 1, 1] as const;

/** For voices made of a few pure tones, which have nothing to filter out. */
const OPEN_FILTER = { fromHertz: 8000, toHertz: 8000, resonance: 0 } as const;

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
    voices: {
      bass: {
        level: 0.62,
        partials: [
          { wave: "sawtooth", multiple: 1, level: 0.6, duration: 0.45 },
          { wave: "sine", multiple: 1, level: 0.8, duration: 0.45 },
        ],
        filter: { fromHertz: 800, toHertz: 160, resonance: 3 },
      },
      lead: {
        level: 0.26,
        partials: [
          { wave: "triangle", multiple: 1, level: 0.8, duration: 0.5 },
          { wave: "square", multiple: 1, level: 0.2, duration: 0.5 },
        ],
        filter: { fromHertz: 3200, toHertz: 900, resonance: 1 },
      },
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
    voices: {
      bass: {
        level: 0.62,
        partials: [
          { wave: "sawtooth", multiple: 1, level: 0.8, duration: 0.24 },
          { wave: "sine", multiple: 1, level: 0.6, duration: 0.24 },
        ],
        filter: { fromHertz: 1500, toHertz: 200, resonance: 6 },
      },
      lead: {
        level: 0.26,
        partials: [
          { wave: "square", multiple: 1, level: 0.45, duration: 0.2 },
          { wave: "triangle", multiple: 2, level: 0.35, duration: 0.12 },
        ],
        filter: { fromHertz: 4000, toHertz: 1100, resonance: 2 },
      },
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
    /** Like an electric piano: pure tones, with the high ones fading first. */
    voices: {
      bass: {
        level: 0.75,
        partials: [
          { wave: "sine", multiple: 1, level: 1, duration: 0.55 },
          { wave: "sine", multiple: 2, level: 0.22, duration: 0.2 },
          { wave: "sine", multiple: 3, level: 0.12, duration: 0.09 },
        ],
        filter: OPEN_FILTER,
      },
      // Only octaves of the note, so that even its overtones belong to the scale.
      lead: {
        level: 0.3,
        partials: [
          { wave: "sine", multiple: 1, level: 1, duration: 1 },
          { wave: "sine", multiple: 2, level: 0.26, duration: 0.6 },
          { wave: "sine", multiple: 4, level: 0.09, duration: 0.16 },
        ],
        filter: OPEN_FILTER,
      },
    },
    accents: [1, 0.5, 0.8, 0.6],
    tape: {
      drive: 3.2,
      inputLevel: 0.62,
      outputLevel: 0.58,
      cutoffHertz: 3000,
      melodyCutoffHertz: 2400,
      wobbleSeconds: 0.0005,
      hissLevel: 0.02,
    },
  },
};
