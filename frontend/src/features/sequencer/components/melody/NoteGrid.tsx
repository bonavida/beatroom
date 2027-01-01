import type { ReactNode } from "react";
import { OptionPicker } from "@/components/OptionPicker";
import { StepButton } from "@/features/sequencer/components/grid/StepButton";
import {
  BEATS,
  HALF_LABELS,
  NOTE_COLORS,
  NOTE_ROWS,
  SECOND_HALF_START,
  TRACK_LABELS,
} from "@/features/sequencer/constants";
import { useGridNavigation } from "@/features/sequencer/hooks/useGridNavigation";
import { usePainting } from "@/features/sequencer/hooks/usePainting";
import { getHalf } from "@/features/sequencer/utils/beats";
import { getNoteName } from "@/features/sequencer/utils/noteNames";
import { NOTE_COUNT } from "@/pattern/constants";
import type { MelodyTrackId } from "@/pattern/types";
import { useBeatStore } from "@/store/beatStore";
import { moveTo } from "@/store/peopleStore";

interface NoteGridProps {
  trackId: MelodyTrackId;
}

/** One row per note of the scale. Narrow screens show half of the steps, so that they stay easy to tap. */
export const NoteGrid = ({ trackId }: NoteGridProps): ReactNode => {
  const { notes, muted } = useBeatStore(({ pattern }) => pattern.melody[trackId]);
  const scale = useBeatStore(({ pattern }) => pattern.scale);
  const toggleNote = useBeatStore((state) => state.toggleNote);
  const { tabStop, setTabStop, getCellProps } = useGridNavigation(NOTE_COUNT);

  const painting = usePainting({
    isOn: ({ row, step }) => notes[step] === NOTE_ROWS[row],
    toggle: ({ row, step }) => {
      const note = NOTE_ROWS[row];
      if (note !== undefined) toggleNote(trackId, step, note);
    },
    paint: (cell, isFilling) => {
      const note = NOTE_ROWS[cell.row];
      if (note === undefined) return;
      const { setNote, removeNote } = useBeatStore.getState();
      const change = isFilling ? setNote : removeNote;
      change(trackId, cell.step, note);
      moveTo({ section: trackId, cell });
    },
  });

  const visibleHalf = getHalf(tabStop.step);
  const getBeatVisibility = (firstStep: number) =>
    getHalf(firstStep) === visibleHalf ? "" : "max-md:hidden";

  return (
    <div className="grid gap-2.5">
      <OptionPicker
        name="Visible steps"
        options={HALF_LABELS}
        selected={visibleHalf}
        onSelect={(half) =>
          setTabStop({ row: tabStop.row, step: half === "first" ? 0 : SECOND_HALF_START })
        }
        className="grid grid-cols-2 md:hidden"
        optionClassName="h-11"
      />
      <div {...painting} className="grid gap-0.75 [--note-columns:1.75rem_minmax(0,1fr)]">
        <div
          aria-hidden="true"
          className="grid grid-cols-(--note-columns) text-[0.9375rem] leading-none font-bold"
        >
          <div className="col-start-2 grid grid-cols-2 gap-x-2.5 md:grid-cols-4">
            {BEATS.map(([firstStep], index) => (
              <span key={firstStep} className={getBeatVisibility(firstStep)}>
                {index + 1}
              </span>
            ))}
          </div>
        </div>
        {NOTE_ROWS.map((note, row) => {
          const { pitch, full } = getNoteName(trackId, scale, note);

          return (
            <div
              key={note}
              className={`grid grid-cols-(--note-columns) items-center ${muted ? "opacity-40" : ""}`}
            >
              <span aria-hidden="true" className="text-sm leading-none font-bold">
                {pitch}
              </span>
              <div className="grid grid-cols-2 gap-x-2.5 md:grid-cols-4">
                {BEATS.map((beat) => (
                  <div
                    key={beat[0]}
                    className={`grid grid-cols-(--beat-columns) gap-0.75 ${getBeatVisibility(beat[0])}`}
                  >
                    {beat.map((step) => {
                      const isOn = notes[step] === note;

                      return (
                        <StepButton
                          key={step}
                          name={`${TRACK_LABELS[trackId]}, ${full}`}
                          section={trackId}
                          cell={{ row, step }}
                          isOn={isOn}
                          onToggle={() => toggleNote(trackId, step, note)}
                          cellProps={getCellProps({ row, step })}
                          className={`h-10 md:h-6.5 ${isOn ? NOTE_COLORS[trackId] : "bg-empty"}`}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
