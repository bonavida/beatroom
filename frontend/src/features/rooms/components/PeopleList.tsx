import type { ReactNode } from "react";
import { PersonMark } from "@/components/PersonMark";
import { getOthers, usePeopleStore } from "@/store/peopleStore";
import type { Section } from "@/store/types";

const SECTION_NAMES: Readonly<Record<Section, string>> = {
  drums: "Drums",
  bass: "Bass",
  lead: "Lead",
};

/** Everyone in the room with their name, starting with this page. */
export const PeopleList = (): ReactNode => {
  const { people, ownId } = usePeopleStore();
  const own = people.filter(({ id }) => id === ownId);

  return (
    <ul className="grid gap-2.5">
      {[...own, ...getOthers({ people, ownId })].map(({ id, name, mark, isOwner, place }) => (
        <li key={id} className="flex items-center gap-3">
          <PersonMark mark={mark} className="size-8" />
          <span className="min-w-0 flex-1 wrap-anywhere">
            <span className="font-bold">{name}</span>
            {id === ownId && ", you"}
            {isOwner && ", owner"}
          </span>
          {id !== ownId && place && <span>{SECTION_NAMES[place.section]}</span>}
        </li>
      ))}
    </ul>
  );
};
