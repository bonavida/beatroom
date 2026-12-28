import type { ReactNode } from "react";
import { KIT_IDS, type KitId } from "@/pattern/pattern";
import { useSequencerStore } from "./store";

const KIT_LABELS: Readonly<Record<KitId, string>> = {
  classic: "Classic",
  funk: "Funk",
  lofi: "Lo-fi",
};

export const KitPicker = (): ReactNode => {
  const currentKit = useSequencerStore(({ pattern }) => pattern.kit);
  const setKit = useSequencerStore((state) => state.setKit);

  return (
    <fieldset className="flex gap-0.5">
      <legend className="sr-only">Kit</legend>
      {KIT_IDS.map((kit) => (
        <label key={kit} className="relative">
          <input
            type="radio"
            name="kit"
            className="peer sr-only"
            checked={kit === currentKit}
            onChange={() => setKit(kit)}
          />
          <span className="bg-empty peer-checked:bg-content peer-checked:text-ground grid h-11 place-items-center px-4 font-semibold peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2">
            {KIT_LABELS[kit]}
          </span>
        </label>
      ))}
    </fieldset>
  );
};
