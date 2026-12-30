import type { ReactNode } from "react";
import { useShallow } from "zustand/react/shallow";
import { MARKS } from "@/components/constants";
import { PersonMark } from "@/components/PersonMark";
import type { GridCell } from "@/features/sequencer/types";
import { getOthers, usePeopleStore } from "@/store/peopleStore";
import type { Section } from "@/store/types";

interface CellMarksProps {
  section: Section;
  cell: GridCell;
}

const MAX_MARKS = 2;

/** The people who are at a cell. The list of people says it in words. */
export const CellMarks = ({ section, cell: { row, step } }: CellMarksProps): ReactNode => {
  const marks = usePeopleStore(
    useShallow((state) =>
      getOthers(state)
        .filter(
          ({ place }) =>
            place?.section === section && place.cell?.row === row && place.cell.step === step,
        )
        .map(({ mark }) => mark),
    ),
  );
  const [first] = marks;
  if (first === undefined) return null;

  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-2 border-3 ${MARKS[first]?.border}`}
    >
      <span className="absolute -top-2 -right-2 flex">
        {marks.slice(0, MAX_MARKS).map((mark) => (
          <PersonMark key={mark} mark={mark} className="size-4.5" />
        ))}
      </span>
    </span>
  );
};
