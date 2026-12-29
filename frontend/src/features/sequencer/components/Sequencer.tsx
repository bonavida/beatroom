import { type CSSProperties, type ReactNode, useState } from "react";
import { StepGrid } from "@/features/sequencer/components/drums/StepGrid";
import { MelodyEditor } from "@/features/sequencer/components/melody/MelodyEditor";
import { Transport } from "@/features/sequencer/components/transport/Transport";
import { SECTION_PANEL_ID } from "@/features/sequencer/constants";
import { useStopOnLeave } from "@/features/sequencer/hooks/useStopOnLeave";
import type { Section } from "@/features/sequencer/types";
import { getBeatColumns } from "@/features/sequencer/utils/beats";
import { getTabId } from "@/features/sequencer/utils/sections";
import { useBeatStore } from "@/store/beatStore";
import { usePlayhead } from "@/store/usePlayhead";
import { KitPicker } from "./KitPicker";
import { SectionTabs } from "./SectionTabs";

export const Sequencer = (): ReactNode => {
  const [section, setSection] = useState<Section>("drums");
  const swing = useBeatStore(({ pattern }) => pattern.swing);
  usePlayhead();
  useStopOnLeave();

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
