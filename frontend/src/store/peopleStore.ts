import { create } from "zustand";
import type { PeopleState } from "./types";

/** Who is in the room of the open beat. Its room fills it in, and the sequencer shows it. */
export const usePeopleStore = create<PeopleState>()(() => ({ people: [] }));

/** Shows the others where this page is. Does nothing with a beat that has no room, such as the draft. */
export const moveTo: NonNullable<PeopleState["moveTo"]> = (place) =>
  usePeopleStore.getState().moveTo?.(place);

/** Everyone but this page. */
export const getOthers = ({ people, ownId }: PeopleState): PeopleState["people"] =>
  people.filter(({ id }) => id !== ownId);
