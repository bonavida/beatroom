import type { KeyboardEvent, ReactNode } from "react";
import { SECTION_LABELS, SECTION_PANEL_ID, SECTIONS } from "@/features/sequencer/constants";
import type { Section } from "@/features/sequencer/types";
import { getNextSection, getTabId } from "@/features/sequencer/utils/sections";

interface SectionTabsProps {
  selected: Section;
  onSelect: (section: Section) => void;
}

export const SectionTabs = ({ selected, onSelect }: SectionTabsProps): ReactNode => {
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;

    const section = getNextSection(event.key, selected);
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
