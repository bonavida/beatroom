import { OPEN_FILTER } from "@/audio/constants";
import type { Kit } from "@/audio/types";
import { createClap, createDrum, createHat } from "./layers";

/** Worn tape. The snare is slightly late on purpose, for a relaxed feel. */
export const LOFI_KIT: Kit = {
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
};
