import type { KeyboardEvent, ReactNode } from "react";
import { getTabId, type Section, SECTION_LABELS, SECTION_PANEL_ID, SECTIONS } from "./sections";

/** Which tab a key leads to, given the position of the current one. After the last comes the first. */
const MOVES = new Map<string, (index: number) => number>([
  ["ArrowLeft", (index) => index - 1],
  ["ArrowRight", (index) => (index + 1) % SECTIONS.length],
  ["Home", () => 0],
  ["End", () => -1],
]);

interface SectionTabsProps {
  selected: Section;
  onSelect: (section: Section) => void;
}

export const SectionTabs = ({ selected, onSelect }: SectionTabsProps): ReactNode => {
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;

    const nextIndex = MOVES.get(event.key)?.(SECTIONS.indexOf(selected));
    const section = nextIndex === undefined ? undefined : SECTIONS.at(nextIndex);
    if (!section) return;

    event.preventDefault();
    onSelect(section);
    document.getElementById(getTabId(section))?.focus();
  };

  return (
    <div role="tablist" aria-label="Section" className="flex gap-x-5.5">
      {SECTIONS.map((section) => (
        <button
          key={section}
          type="button"
          role="tab"
          id={getTabId(section)}
          aria-selected={section === selected}
          aria-controls={SECTION_PANEL_ID}
          tabIndex={section === selected ? 0 : -1}
          onClick={() => onSelect(section)}
          onKeyDown={handleKeyDown}
          className="aria-selected:border-content h-11 border-b-4 border-transparent text-[1.625rem] leading-none font-extrabold tracking-[-0.03em] opacity-60 aria-selected:opacity-100"
        >
          {SECTION_LABELS[section]}
        </button>
      ))}
    </div>
  );
};
