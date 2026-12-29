import { EVEN_ACCENTS } from "@/audio/constants";
import type { Kit } from "@/audio/types";
import { createClap, createDrum, createHat } from "./layers";

/** Round and long, like the drum machines of the eighties. */
export const CLASSIC_KIT: Kit = {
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
};
