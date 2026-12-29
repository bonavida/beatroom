import type { ReactNode } from "react";
import { useBeatStore } from "@/store/beatStore";

export const ClearButton = (): ReactNode => {
  const canUndo = useBeatStore((state) => state.patternBeforeClear !== undefined);
  const clear = useBeatStore((state) => state.clear);
  const undoClear = useBeatStore((state) => state.undoClear);

  return (
    <button
      type="button"
      onClick={canUndo ? undoClear : clear}
      className="-mr-2 ml-auto h-11 px-2 font-semibold md:order-2"
    >
      {canUndo ? "Undo" : "Clear"}
    </button>
  );
};
