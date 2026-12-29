import { EVEN_ACCENTS } from "@/audio/constants";
import type { Kit } from "@/audio/types";
import { createClap, createDrum, createHat } from "./layers";

/** Short and dry, like a drummer in a small room. */
export const FUNK_KIT: Kit = {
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
};
