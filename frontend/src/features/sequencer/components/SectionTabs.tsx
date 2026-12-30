import type { KeyboardEvent, ReactNode } from "react";
import { SECTION_LABELS, SECTION_PANEL_ID, SECTIONS } from "@/features/sequencer/constants";
import { getNextSection, getTabId } from "@/features/sequencer/utils/sections";
import type { Section } from "@/store/types";
import { SectionMarks } from "./SectionMarks";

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
    <div role="tablist" aria-label="Section" className="flex gap-x-4 sm:gap-x-5.5">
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
          className="group aria-selected:border-content flex h-11 items-center gap-1.5 border-b-4 border-transparent text-[1.625rem] leading-none font-extrabold tracking-[-0.03em]"
        >
          <span className="opacity-60 group-aria-selected:opacity-100">
            {SECTION_LABELS[section]}
          </span>
          {section !== selected && <SectionMarks section={section} />}
        </button>
      ))}
    </div>
  );
};
