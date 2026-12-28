import type { ReactNode } from "react";
import { OptionPicker } from "@/components/OptionPicker";
import type { ScaleId } from "@/pattern/scales";
import { useBeatStore } from "@/store/beatStore";

const SCALE_LABELS: Readonly<Record<ScaleId, string>> = {
  minor: "Minor",
  major: "Major",
  japanese: "Japanese",
};

export const ScalePicker = (): ReactNode => {
  const scale = useBeatStore(({ pattern }) => pattern.scale);
  const setScale = useBeatStore((state) => state.setScale);

  return (
    <div className="flex items-center gap-3 md:block">
      <span aria-hidden="true" className="font-semibold md:mb-1.5 md:block">
        Scale
      </span>
      <OptionPicker
        name="Scale"
        options={SCALE_LABELS}
        selected={scale}
        onSelect={setScale}
        className="flex flex-wrap"
        optionClassName="h-11 px-2.5 text-[0.9375rem] md:h-9"
      />
    </div>
  );
};
