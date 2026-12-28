import type { ReactNode } from "react";
import { OptionPicker } from "@/components/OptionPicker";
import type { KitId } from "@/pattern/pattern";
import { useBeatStore } from "@/store/beatStore";

const KIT_LABELS: Readonly<Record<KitId, string>> = {
  classic: "Classic",
  funk: "Funk",
  lofi: "Lo-fi",
};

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
