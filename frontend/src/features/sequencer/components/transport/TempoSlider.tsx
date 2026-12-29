import type { ReactNode } from "react";
import { MAX_TEMPO, MIN_TEMPO } from "@/pattern/constants";
import { useBeatStore } from "@/store/beatStore";

export const TempoSlider = (): ReactNode => {
  const tempo = useBeatStore(({ pattern }) => pattern.tempo);
  const setTempo = useBeatStore((state) => state.setTempo);

  return (
    <label className="flex max-w-75 min-w-0 flex-1 items-center gap-2.5 font-semibold">
      <span className="max-lg:sr-only">Tempo</span>
      <input
        type="range"
        min={MIN_TEMPO}
        max={MAX_TEMPO}
        value={tempo}
        aria-valuetext={`${tempo} beats per minute`}
        onChange={({ target }) => setTempo(target.valueAsNumber)}
        className="w-full min-w-0"
      />
      <span aria-hidden="true" className="min-w-18 whitespace-nowrap tabular-nums">
        {tempo} BPM
      </span>
    </label>
  );
};
