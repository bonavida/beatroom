import type { ReactNode } from "react";
import type { KitId } from "@/pattern/pattern";
import { OptionPicker } from "./OptionPicker";
import { useSequencerStore } from "./store";

const KIT_LABELS: Readonly<Record<KitId, string>> = {
  classic: "Classic",
  funk: "Funk",
  lofi: "Lo-fi",
};

export const KitPicker = (): ReactNode => {
  const kit = useSequencerStore(({ pattern }) => pattern.kit);
  const setKit = useSequencerStore((state) => state.setKit);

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
