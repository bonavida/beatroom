import { type ReactNode, useState } from "react";
import { TRACK_IDS } from "@/pattern/pattern";
import type { GridCell } from "./gridNavigation";
import { TrackRow } from "./TrackRow";

const BEAT_NUMBERS = [1, 2, 3, 4];
const FIRST_CELL: GridCell = { trackId: "kick", step: 0 };

export const StepGrid = (): ReactNode => {
  // Tab stops once in the whole grid, at the last step that was used. Arrow keys do the rest.
  const [tabStop, setTabStop] = useState(FIRST_CELL);

  return (
    <div className="grid gap-1 [--track-columns:clamp(10.5rem,22vw,15.5rem)_minmax(0,1fr)]">
      <div
        aria-hidden="true"
        className="hidden gap-3.5 text-[0.9375rem] leading-none font-bold sm:grid sm:grid-cols-(--track-columns)"
      >
        <div className="col-start-2 grid grid-cols-4 gap-x-2.5">
          {BEAT_NUMBERS.map((beat) => (
            <span key={beat}>{beat}</span>
          ))}
        </div>
      </div>
      {TRACK_IDS.map((trackId) => (
        <TrackRow
          key={trackId}
          trackId={trackId}
          tabStop={trackId === tabStop.trackId ? tabStop.step : undefined}
          onStepFocus={setTabStop}
        />
      ))}
    </div>
  );
};
