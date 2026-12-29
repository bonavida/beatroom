import { useEffect } from "react";
import { useBeatStore } from "@/store/beatStore";

/** Another page has no button to stop the beat with. */
export const useStopOnLeave = (): void => {
  useEffect(
    () => () => {
      const { isPlaying, togglePlaying } = useBeatStore.getState();
      if (isPlaying) togglePlaying();
    },
    [],
  );
};
