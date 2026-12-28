import type { ReactNode } from "react";
import type { CellProps } from "@/features/sequencer/types";
import { useBeatStore } from "@/store/beatStore";

interface StepButtonProps {
  /** What it plays, such as "Kick" or "Bass, C2". */
  name: string;
  step: number;
  isOn: boolean;
  onToggle: () => void;
  cellProps: CellProps;
  className: string;
  children?: ReactNode;
}

/** A cell of the drum grid or the note grid. */
export const StepButton = ({
  name,
  step,
  isOn,
  onToggle,
  cellProps,
  className,
  children,
}: StepButtonProps): ReactNode => {
  // Selecting the comparison, not the step, renders only the column that changes.
  const isCurrent = useBeatStore(({ currentStep }) => currentStep === step);

  return (
    <button
      {...cellProps}
      type="button"
      aria-label={`${name}, step ${step + 1}`}
      aria-pressed={isOn}
      data-current={isCurrent}
      onClick={onToggle}
      className={`ring-content grid place-items-center ring-inset focus-visible:z-1 data-[current=true]:ring-3 ${className}`}
    >
      {children}
    </button>
  );
};
