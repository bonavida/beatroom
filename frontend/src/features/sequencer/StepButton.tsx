import type { KeyboardEvent, ReactNode } from "react";
import { getNextCell, type GridCell } from "./gridNavigation";
import { useSequencerStore } from "./store";
import { TRACK_LABELS } from "./tracks";
import { TrackShape } from "./TrackShape";

const getStepId = ({ trackId, step }: GridCell) => `${trackId}-${step}`;

/** Moves the focus with the arrow keys, as in a spreadsheet. */
const handleKeyDown = (event: KeyboardEvent, cell: GridCell) => {
  // With a modifier, these keys belong to the browser. Alt and left arrow goes back, for example.
  if (event.altKey || event.ctrlKey || event.metaKey) return;

  const nextCell = getNextCell(event.key, cell);
  if (!nextCell) return;

  event.preventDefault();
  document.getElementById(getStepId(nextCell))?.focus();
};

interface StepButtonProps extends GridCell {
  isOn: boolean;
  /** Whether the Tab key stops here. Only one step of the grid does. */
  isTabStop: boolean;
  onFocus: (cell: GridCell) => void;
}

export const StepButton = ({
  trackId,
  step,
  isOn,
  isTabStop,
  onFocus,
}: StepButtonProps): ReactNode => {
  // Selecting the comparison, not the step, renders only the column that changes.
  const isCurrent = useSequencerStore(({ currentStep }) => currentStep === step);
  const toggleStep = useSequencerStore((state) => state.toggleStep);

  return (
    <button
      type="button"
      id={getStepId({ trackId, step })}
      tabIndex={isTabStop ? 0 : -1}
      aria-label={`${TRACK_LABELS[trackId]}, step ${step + 1}`}
      aria-pressed={isOn}
      data-current={isCurrent}
      onClick={() => toggleStep(trackId, step)}
      onFocus={() => onFocus({ trackId, step })}
      onKeyDown={(event) => handleKeyDown(event, { trackId, step })}
      className="bg-empty ring-content grid h-10 place-items-center ring-inset focus-visible:z-1 data-[current=true]:ring-3 sm:h-8.5"
    >
      {isOn && <TrackShape trackId={trackId} />}
    </button>
  );
};
