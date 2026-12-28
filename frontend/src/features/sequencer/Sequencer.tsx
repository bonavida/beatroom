import type { ReactNode } from "react";
import { KitPicker } from "./KitPicker";
import { StepGrid } from "./StepGrid";
import { Transport } from "./Transport";
import { usePlayhead } from "./usePlayhead";

export const Sequencer = (): ReactNode => {
  usePlayhead();

  return (
    <section aria-label="Sequencer" className="grid gap-3">
      <Transport />
      <KitPicker />
      <StepGrid />
    </section>
  );
};
