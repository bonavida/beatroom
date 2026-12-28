import { type CSSProperties, type ReactNode, useState } from "react";
import { getBeatColumns } from "./beats";
import { KitPicker } from "./KitPicker";
import { MelodyEditor } from "./MelodyEditor";
import { getTabId, type Section, SECTION_PANEL_ID } from "./sections";
import { SectionTabs } from "./SectionTabs";
import { StepGrid } from "./StepGrid";
import { useSequencerStore } from "./store";
import { Transport } from "./Transport";
import { usePlayhead } from "./usePlayhead";

export const Sequencer = (): ReactNode => {
  const [section, setSection] = useState<Section>("drums");
  const swing = useSequencerStore(({ pattern }) => pattern.swing);
  usePlayhead();

  return (
    <section aria-label="Sequencer" className="grid gap-3">
      <Transport />
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2.5">
        <SectionTabs selected={section} onSelect={setSection} />
        <KitPicker />
      </div>
      <div
        role="tabpanel"
        id={SECTION_PANEL_ID}
        aria-labelledby={getTabId(section)}
        className="[--track-columns:clamp(10.5rem,22vw,15.5rem)_minmax(0,1fr)]"
        style={{ "--beat-columns": getBeatColumns(swing) } as CSSProperties}
      >
        {section === "drums" ? <StepGrid /> : <MelodyEditor trackId={section} />}
      </div>
    </section>
  );
};
