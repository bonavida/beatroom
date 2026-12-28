import type { ReactNode } from "react";
import type { TrackId } from "@/pattern/pattern";
import { useSequencerStore } from "./store";
import { TRACK_LABELS } from "./tracks";
import { TrackShape } from "./TrackShape";

interface StepButtonProps {
  trackId: TrackId;
  step: number;
  isOn: boolean;
}

export const StepButton = ({ trackId, step, isOn }: StepButtonProps): ReactNode => {
  // Selecting the comparison, not the step, renders only the column that changes.
  const isCurrent = useSequencerStore(({ currentStep }) => currentStep === step);
  const toggleStep = useSequencerStore((state) => state.toggleStep);

  return (
    <button
      type="button"
      aria-label={`${TRACK_LABELS[trackId]}, step ${step + 1}`}
      aria-pressed={isOn}
      data-current={isCurrent}
      onClick={() => toggleStep(trackId, step)}
      className="bg-empty ring-content grid h-10 place-items-center ring-inset data-[current=true]:ring-3 sm:h-8.5"
    >
      {isOn && <TrackShape trackId={trackId} />}
    </button>
  );
};
