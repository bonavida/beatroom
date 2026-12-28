import type { ReactNode } from "react";
import { MAX_SWING, MAX_TEMPO, MIN_SWING, MIN_TEMPO } from "@/pattern/pattern";
import { useSequencerStore } from "./store";

const PLAY_ICON = "M3 1l12 7-12 7z";
const STOP_ICON = "M2 2h12v12H2z";
/** Coarse enough for the arrow keys to make a difference that can be heard. */
const SWING_INCREMENT = 0.05;

/** A word says more than a percentage about something that is felt. */
const getSwingLabel = (swing: number) => {
  if (swing === MIN_SWING) return "Off";
  if (swing <= 1 / 3) return "Light";
  if (swing <= 2 / 3) return "Medium";
  return "Heavy";
};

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

const SwingSlider = () => {
  const swing = useSequencerStore(({ pattern }) => pattern.swing);
  const setSwing = useSequencerStore((state) => state.setSwing);
  const label = getSwingLabel(swing);

  return (
    <label className="flex min-w-0 items-center gap-2.5 font-semibold md:order-1 md:max-w-75 md:flex-1">
      <span>Swing</span>
      <input
        type="range"
        min={MIN_SWING}
        max={MAX_SWING}
        step={SWING_INCREMENT}
        value={swing}
        aria-valuetext={label}
        onChange={({ target }) => setSwing(target.valueAsNumber)}
        className="w-full min-w-0"
      />
      <span aria-hidden="true" className="min-w-16">
        {label}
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
      className="-mr-2 ml-auto h-11 px-2 font-semibold md:order-2"
    >
      {canUndo ? "Undo" : "Clear"}
    </button>
  );
};

/**
 * One row on wide screens. On narrow ones there is no room for the swing, which goes below, and only the
 * main controls stay in view. `contents` removes the box that each layout does not need.
 */
export const Transport = (): ReactNode => (
  <div className="max-md:contents md:flex md:items-center md:gap-x-6 md:border-y-3 md:py-1.75">
    <div className="bg-ground max-md:sticky max-md:top-0 max-md:z-10 max-md:flex max-md:items-center max-md:gap-x-3 max-md:border-y-3 max-md:py-1.75 md:contents">
      <PlayButton />
      <TempoSlider />
      <ClearButton />
    </div>
    <SwingSlider />
  </div>
);
