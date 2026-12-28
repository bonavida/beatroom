import type { CSSProperties, ReactNode } from "react";
import { getBeatColumns } from "./beats";
import { KitPicker } from "./KitPicker";
import { StepGrid } from "./StepGrid";
import { useSequencerStore } from "./store";
import { Transport } from "./Transport";
import { usePlayhead } from "./usePlayhead";

export const Sequencer = (): ReactNode => {
  const swing = useSequencerStore(({ pattern }) => pattern.swing);
  usePlayhead();

  return (
    <section
      aria-label="Sequencer"
      className="grid gap-3 [--track-columns:clamp(10.5rem,22vw,15.5rem)_minmax(0,1fr)]"
      style={{ "--beat-columns": getBeatColumns(swing) } as CSSProperties}
    >
      <Transport />
      <KitPicker />
      <StepGrid />
    </section>
  );
};
