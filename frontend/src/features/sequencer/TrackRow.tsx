import type { ReactNode } from "react";
import type { TrackId } from "@/pattern/pattern";
import type { GridCell } from "./gridNavigation";
import { StepButton } from "./StepButton";
import { useSequencerStore } from "./store";
import { TRACK_LABELS } from "./tracks";

/** The steps of each beat. */
const BEATS = [
  [0, 1, 2, 3],
  [4, 5, 6, 7],
  [8, 9, 10, 11],
  [12, 13, 14, 15],
] as const;

const VOLUME_PERCENT = 100;

interface MuteIconProps {
  isMuted: boolean;
}

const MuteIcon = ({ isMuted }: MuteIconProps) => (
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    className="size-5.5 fill-none stroke-current stroke-[2.4] [stroke-linecap:round] [stroke-linejoin:round]"
  >
    <path className="fill-current" d="M4 9v6h4l5 4V5L8 9z" />
    <path d={isMuted ? "M17 9.5l5 5m0-5l-5 5" : "M17 8.5a5 5 0 0 1 0 7"} />
  </svg>
);

interface TrackRowProps {
  trackId: TrackId;
  /** The step of this track where the Tab key stops, if the grid has it here. */
  tabStop: number | undefined;
  onStepFocus: (cell: GridCell) => void;
}

export const TrackRow = ({ trackId, tabStop, onStepFocus }: TrackRowProps): ReactNode => {
  const { steps, volume, muted } = useSequencerStore(({ pattern }) => pattern.tracks[trackId]);
  const setVolume = useSequencerStore((state) => state.setVolume);
  const toggleMuted = useSequencerStore((state) => state.toggleMuted);
  const label = TRACK_LABELS[trackId];

  return (
    <div className="grid gap-0.5 sm:grid-cols-(--track-columns) sm:items-center sm:gap-3.5">
      <div className="grid grid-cols-[1fr_7rem_2.5rem] items-center gap-1.5 sm:grid-cols-[5rem_minmax(0,1fr)_2rem] lg:grid-cols-[minmax(0,1fr)_6rem_2.25rem]">
        <span aria-hidden="true" className="leading-none font-semibold">
          {label}
        </span>
        <input
          type="range"
          aria-label={`${label} volume`}
          min={0}
          max={VOLUME_PERCENT}
          value={Math.round(volume * VOLUME_PERCENT)}
          onChange={({ target }) => setVolume(trackId, target.valueAsNumber / VOLUME_PERCENT)}
          className="w-full min-w-0"
        />
        <button
          type="button"
          aria-label={`Mute ${label}`}
          aria-pressed={muted}
          onClick={() => toggleMuted(trackId)}
          className="grid h-10 place-items-center sm:h-8.5"
        >
          <MuteIcon isMuted={muted} />
        </button>
      </div>
      <div
        className={`grid grid-cols-2 gap-x-2.5 gap-y-1 sm:grid-cols-4 ${muted ? "opacity-40" : ""}`}
      >
        {BEATS.map((beat) => (
          <div key={beat[0]} className="grid grid-cols-(--beat-columns) gap-0.75">
            {beat.map((step) => (
              <StepButton
                key={step}
                trackId={trackId}
                step={step}
                isOn={steps[step] ?? false}
                isTabStop={step === tabStop}
                onFocus={onStepFocus}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};
