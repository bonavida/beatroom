import type { ReactNode } from "react";
import { MAX_TEMPO, MIN_TEMPO } from "@/pattern/pattern";
import { useSequencerStore } from "./store";

const PLAY_ICON = "M3 1l12 7-12 7z";
const STOP_ICON = "M2 2h12v12H2z";

const PlayButton = () => {
  const isPlaying = useSequencerStore((state) => state.isPlaying);
  const togglePlaying = useSequencerStore((state) => state.togglePlaying);

  return (
    <button
      type="button"
      onClick={togglePlaying}
      className="bg-content text-ground inline-flex h-11.5 min-w-28 items-center justify-center gap-2.5 text-lg font-bold"
    >
      <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 fill-current">
        <path d={isPlaying ? STOP_ICON : PLAY_ICON} />
      </svg>
      {isPlaying ? "Stop" : "Play"}
    </button>
  );
};

const TempoSlider = () => {
  const tempo = useSequencerStore(({ pattern }) => pattern.tempo);
  const setTempo = useSequencerStore((state) => state.setTempo);

  return (
    <label className="flex max-w-80 min-w-0 flex-1 items-center gap-2.5 font-semibold">
      <span className="max-sm:sr-only">Tempo</span>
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

const ClearButton = () => {
  const canUndo = useSequencerStore((state) => state.patternBeforeClear !== undefined);
  const clear = useSequencerStore((state) => state.clear);
  const undoClear = useSequencerStore((state) => state.undoClear);

  return (
    <button
      type="button"
      onClick={canUndo ? undoClear : clear}
      className="-mr-2 ml-auto h-11 px-2 font-semibold"
    >
      {canUndo ? "Undo" : "Clear"}
    </button>
  );
};

export const Transport = (): ReactNode => (
  <div className="bg-ground flex items-center gap-x-6 border-y-3 py-1.75 max-sm:sticky max-sm:top-0 max-sm:z-10 max-sm:gap-x-3">
    <PlayButton />
    <TempoSlider />
    <ClearButton />
  </div>
);
