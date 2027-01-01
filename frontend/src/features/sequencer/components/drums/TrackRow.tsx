import type { ReactNode } from "react";
import { MixControls } from "@/features/sequencer/components/grid/MixControls";
import { StepButton } from "@/features/sequencer/components/grid/StepButton";
import { BEATS, TRACK_LABELS } from "@/features/sequencer/constants";
import type { CellProps } from "@/features/sequencer/types";
import type { TrackId } from "@/pattern/types";
import { useBeatStore } from "@/store/beatStore";
import { TrackName } from "./TrackName";
import { TrackShape } from "./TrackShape";

interface TrackRowProps {
  trackId: TrackId;
  row: number;
  /** Of the sound that it plays instead of the one of its kit. */
  soundName?: string;
  onOpenSound?: (trackId: TrackId) => void;
  getStepProps: (step: number) => CellProps;
}

export const TrackRow = ({
  trackId,
  row,
  soundName,
  onOpenSound,
  getStepProps,
}: TrackRowProps): ReactNode => {
  const { steps, muted } = useBeatStore(({ pattern }) => pattern.tracks[trackId]);
  const toggleStep = useBeatStore((state) => state.toggleStep);
  const label = TRACK_LABELS[trackId];

  return (
    <div className="grid gap-0.5 sm:grid-cols-(--track-columns) sm:items-center sm:gap-3.5">
      <div className="grid grid-cols-[1fr_7rem_2.5rem] items-center gap-1.5 sm:grid-cols-[5.5rem_minmax(0,1fr)_2rem] lg:grid-cols-[minmax(5.5rem,1fr)_minmax(0,6rem)_2.25rem]">
        <TrackName
          name={label}
          soundName={soundName}
          onOpen={onOpenSound && (() => onOpenSound(trackId))}
        />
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
                section="drums"
                cell={{ row, step }}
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
