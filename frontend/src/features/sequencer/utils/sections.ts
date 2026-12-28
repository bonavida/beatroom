import { SECTIONS } from "@/features/sequencer/constants";
import type { Section } from "@/features/sequencer/types";

/** After the last section comes the first. */
const MOVES = new Map<string, (index: number) => number>([
  ["ArrowLeft", (index) => index - 1],
  ["ArrowRight", (index) => (index + 1) % SECTIONS.length],
  ["Home", () => 0],
  ["End", () => -1],
]);

export const getTabId = (section: Section): string => `section-${section}`;

/** The section that a key leads to. Nothing if the key does not move. */
export const getNextSection = (key: string, section: Section): Section | undefined => {
  const nextIndex = MOVES.get(key)?.(SECTIONS.indexOf(section));
  return nextIndex === undefined ? undefined : SECTIONS.at(nextIndex);
};
