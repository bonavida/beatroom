import type { ReactNode } from "react";
import type { CellProps, GridCell } from "@/features/sequencer/types";
import { useBeatStore } from "@/store/beatStore";
import { moveTo } from "@/store/peopleStore";
import type { Section } from "@/store/types";
import { CellMarks } from "./CellMarks";

interface StepButtonProps {
  /** What it plays, such as "Kick" or "Bass, C2". */
  name: string;
  section: Section;
  cell: GridCell;
  isOn: boolean;
  onToggle: () => void;
  cellProps: CellProps;
  className: string;
  children?: ReactNode;
}

/** A cell of the drum grid or the note grid. */
export const StepButton = ({
  name,
  section,
  cell,
  isOn,
  onToggle,
  cellProps,
  className,
  children,
}: StepButtonProps): ReactNode => {
  // Selecting the comparison, not the step, renders only the column that changes.
  const isCurrent = useBeatStore(({ currentStep }) => currentStep === cell.step);

  const point = () => moveTo({ section, cell });

  return (
    // A finger that moves sideways paints, and one that moves up or down still scrolls.
    <button
      {...cellProps}
      type="button"
      aria-label={`${name}, step ${cell.step + 1}`}
      aria-pressed={isOn}
      data-row={cell.row}
      data-step={cell.step}
      data-current={isCurrent}
      onClick={onToggle}
      onPointerEnter={point}
      onFocus={() => {
        cellProps.onFocus();
        point();
      }}
      className={`ring-content relative grid touch-pan-y touch-pinch-zoom place-items-center ring-inset focus-visible:z-1 data-[current=true]:ring-3 ${className}`}
    >
      {children}
      <CellMarks section={section} cell={cell} />
    </button>
  );
};
