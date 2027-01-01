import type { ReactNode } from "react";
import { BEATS } from "@/features/sequencer/constants";
import { useGridNavigation } from "@/features/sequencer/hooks/useGridNavigation";
import { usePainting } from "@/features/sequencer/hooks/usePainting";
import { TRACK_IDS } from "@/pattern/constants";
import type { TrackId } from "@/pattern/types";
import { useBeatStore } from "@/store/beatStore";
import { moveTo } from "@/store/peopleStore";
import type { ChosenSounds } from "@/store/types";
import { TrackRow } from "./TrackRow";

interface StepGridProps {
  sounds?: ChosenSounds;
  onOpenSound?: (trackId: TrackId) => void;
}

export const StepGrid = ({ sounds, onOpenSound }: StepGridProps): ReactNode => {
  const { getCellProps } = useGridNavigation(TRACK_IDS.length);
  const painting = usePainting({
    isOn: ({ row, step }) => {
      const trackId = TRACK_IDS[row];
      return Boolean(trackId && useBeatStore.getState().pattern.tracks[trackId].steps[step]);
    },
    toggle: ({ row, step }) => {
      const trackId = TRACK_IDS[row];
      if (trackId) useBeatStore.getState().toggleStep(trackId, step);
    },
    paint: (cell, isFilling) => {
      const trackId = TRACK_IDS[cell.row];
      if (!trackId) return;
      useBeatStore.getState().setStep(trackId, cell.step, isFilling);
      moveTo({ section: "drums", cell });
    },
  });

  return (
    <div {...painting} className="grid gap-1">
      <div
        aria-hidden="true"
        className="hidden gap-3.5 text-[0.9375rem] leading-none font-bold sm:grid sm:grid-cols-(--track-columns)"
      >
        <div className="col-start-2 grid grid-cols-4 gap-x-2.5">
          {BEATS.map(([firstStep], index) => (
            <span key={firstStep}>{index + 1}</span>
          ))}
        </div>
      </div>
      {TRACK_IDS.map((trackId, row) => (
        <TrackRow
          key={trackId}
          trackId={trackId}
          row={row}
          soundName={sounds?.[trackId]?.name}
          onOpenSound={onOpenSound}
          getStepProps={(step) => getCellProps({ row, step })}
        />
      ))}
    </div>
  );
};
