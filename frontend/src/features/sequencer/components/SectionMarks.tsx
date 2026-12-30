import type { ReactNode } from "react";
import { useShallow } from "zustand/react/shallow";
import { PersonMark } from "@/components/PersonMark";
import { getOthers, usePeopleStore } from "@/store/peopleStore";
import type { Section } from "@/store/types";

interface SectionMarksProps {
  section: Section;
}

const MAX_MARKS = 3;

/** The people who are in a section that is not on screen. */
export const SectionMarks = ({ section }: SectionMarksProps): ReactNode => {
  const marks = usePeopleStore(
    useShallow((state) =>
      getOthers(state)
        .filter(({ place }) => place?.section === section)
        .map(({ mark }) => mark),
    ),
  );

  return (
    <span className="flex">
      {marks.slice(0, MAX_MARKS).map((mark) => (
        <PersonMark key={mark} mark={mark} className="size-4.5" />
      ))}
    </span>
  );
};
