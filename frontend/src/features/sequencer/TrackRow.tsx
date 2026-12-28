import type { ReactNode } from "react";
import type { TrackId } from "@/pattern/pattern";
import { BEATS } from "./beats";
import { MixControls } from "./MixControls";
import { StepButton } from "./StepButton";
import { useSequencerStore } from "./store";
import { TRACK_LABELS } from "./tracks";
import { TrackShape } from "./TrackShape";
import type { CellProps } from "./useGridNavigation";

interface TrackRowProps {
  trackId: TrackId;
  getStepProps: (step: number) => CellProps;
}

export const TrackRow = ({ trackId, getStepProps }: TrackRowProps): ReactNode => {
  const { steps, muted } = useSequencerStore(({ pattern }) => pattern.tracks[trackId]);
  const toggleStep = useSequencerStore((state) => state.toggleStep);
  const label = TRACK_LABELS[trackId];

  return (
    <div className="grid gap-0.5 sm:grid-cols-(--track-columns) sm:items-center sm:gap-3.5">
      <div className="grid grid-cols-[1fr_7rem_2.5rem] items-center gap-1.5 sm:grid-cols-[5rem_minmax(0,1fr)_2rem] lg:grid-cols-[minmax(0,1fr)_6rem_2.25rem]">
        <span aria-hidden="true" className="leading-none font-semibold">
          {label}
        </span>
        <MixControls trackId={trackId} />
      </div>
      <div
        className={`grid grid-cols-2 gap-x-2.5 gap-y-1 sm:grid-cols-4 ${muted ? "opacity-40" : ""}`}
      >
        {BEATS.map((beat) => (
          <div key={beat[0]} className="grid grid-cols-(--beat-columns) gap-0.75">
            {beat.map((step) => (
              <StepButton
                key={step}
                name={label}
                step={step}
                isOn={steps[step] ?? false}
                onToggle={() => toggleStep(trackId, step)}
                cellProps={getStepProps(step)}
                className="bg-empty h-10 sm:h-8.5"
              >
                {steps[step] && <TrackShape trackId={trackId} />}
              </StepButton>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};
