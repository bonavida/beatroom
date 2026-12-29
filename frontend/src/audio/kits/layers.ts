import type { Layer, ToneLayer } from "@/audio/types";

/** Several people never clap at the same instant, so a clap is three bursts in a row. */
export const createClap = (filterHertz: number, tailSeconds: number): readonly Layer[] => {
  const burst = { kind: "noise", filter: "bandpass", filterHertz, level: 0.8 } as const;

  return [
    { ...burst, duration: 0.02 },
    { ...burst, duration: 0.02, delay: 0.012 },
    { ...burst, duration: tailSeconds, delay: 0.026 },
  ];
};

export const createHat = (filterHertz: number, duration: number): readonly Layer[] => [
  { kind: "noise", filter: "highpass", filterHertz, level: 0.3, duration },
];

export const createDrum = (fromHertz: number, toHertz: number, duration: number): ToneLayer => ({
  kind: "tone",
  wave: "sine",
  fromHertz,
  toHertz,
  level: 1,
  duration,
});
