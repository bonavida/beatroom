import { type CSSProperties, type ReactNode, useEffect, useState } from "react";
import { StepGrid } from "@/features/sequencer/components/drums/StepGrid";
import { MelodyEditor } from "@/features/sequencer/components/melody/MelodyEditor";
import { Transport } from "@/features/sequencer/components/transport/Transport";
import { SECTION_PANEL_ID } from "@/features/sequencer/constants";
import { useStopOnLeave } from "@/features/sequencer/hooks/useStopOnLeave";
import { getBeatColumns } from "@/features/sequencer/utils/beats";
import { getTabId } from "@/features/sequencer/utils/sections";
import type { TrackId } from "@/pattern/types";
import { useBeatStore } from "@/store/beatStore";
import { moveTo } from "@/store/peopleStore";
import type { ChosenSounds, Section } from "@/store/types";
import { usePlayhead } from "@/store/usePlayhead";
import { KitPicker } from "./KitPicker";
import { SectionTabs } from "./SectionTabs";

interface SequencerProps {
  /** The tracks that do not play the sound of their kit. */
  sounds?: ChosenSounds;
  /** Opens the choice of a sound. Without it, the sounds are only shown. */
  onOpenSound?: (trackId: TrackId) => void;
}

export const Sequencer = ({ sounds, onOpenSound }: SequencerProps): ReactNode => {
  const [section, setSection] = useState<Section>("drums");
  const swing = useBeatStore(({ pattern }) => pattern.swing);
  usePlayhead();
  useStopOnLeave();

  // The others see in which section this page is, before it points at any step.
  useEffect(() => moveTo({ section, cell: null }), [section]);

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
        // A finger always leaves after a tap, and the step that it touched is still the last one.
        onPointerLeave={({ pointerType }) =>
          pointerType !== "touch" && moveTo({ section, cell: null })
        }
        className="[--track-columns:clamp(10.5rem,22vw,15.5rem)_minmax(0,1fr)]"
        style={{ "--beat-columns": getBeatColumns(swing) } as CSSProperties}
      >
        {section === "drums" ? (
          <StepGrid sounds={sounds} onOpenSound={onOpenSound} />
        ) : (
          <MelodyEditor trackId={section} />
        )}
      </div>
    </section>
  );
};
