import type { ReactNode } from "react";
import { BEATS } from "@/features/sequencer/constants";
import { useGridNavigation } from "@/features/sequencer/hooks/useGridNavigation";
import { TRACK_IDS } from "@/pattern/constants";
import { TrackRow } from "./TrackRow";

export const StepGrid = (): ReactNode => {
  const { getCellProps } = useGridNavigation(TRACK_IDS.length);

  return (
    <div className="grid gap-1">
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
          getStepProps={(step) => getCellProps({ row, step })}
        />
      ))}
    </div>
  );
};
