import type { ReactNode } from "react";
import { OptionPicker } from "@/components/OptionPicker";
import { KIT_LABELS } from "@/features/sequencer/constants";
import { useBeatStore } from "@/store/beatStore";

export const KitPicker = (): ReactNode => {
  const kit = useBeatStore(({ pattern }) => pattern.kit);
  const setKit = useBeatStore((state) => state.setKit);

  return (
    <OptionPicker
      name="Kit"
      options={KIT_LABELS}
      selected={kit}
      onSelect={setKit}
      className="flex"
      optionClassName="h-11 px-4"
    />
  );
};
