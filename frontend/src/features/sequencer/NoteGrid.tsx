import type { ReactNode } from "react";
import { OptionPicker } from "@/components/OptionPicker";
import { type MelodyTrackId, NOTE_COUNT, STEP_COUNT } from "@/pattern/pattern";
import { useBeatStore } from "@/store/beatStore";
import { BEATS } from "./beats";
import { getNoteName } from "./noteNames";
import { StepButton } from "./StepButton";
import { TRACK_LABELS } from "./tracks";
import { useGridNavigation } from "./useGridNavigation";

const HALF_LABELS = { first: "Steps 1 to 8", second: "Steps 9 to 16" } as const;

type Half = keyof typeof HALF_LABELS;

const SECOND_HALF_START = STEP_COUNT / 2;

const getHalf = (step: number): Half => (step < SECOND_HALF_START ? "first" : "second");

/** From high to low, as in written music. */
const NOTES = Array.from({ length: NOTE_COUNT }, (_, row) => NOTE_COUNT - 1 - row);

const NOTE_COLORS: Readonly<Record<MelodyTrackId, string>> = {
  bass: "bg-ink-b",
  lead: "bg-content",
};

interface NoteGridProps {
  trackId: MelodyTrackId;
}

/** One row per note of the scale. Narrow screens show half of the steps, so that they stay easy to tap. */
export const NoteGrid = ({ trackId }: NoteGridProps): ReactNode => {
  const { notes, muted } = useBeatStore(({ pattern }) => pattern.melody[trackId]);
  const scale = useBeatStore(({ pattern }) => pattern.scale);
  const toggleNote = useBeatStore((state) => state.toggleNote);
  const { tabStop, setTabStop, getCellProps } = useGridNavigation(NOTE_COUNT);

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
      <div className="grid gap-0.75 [--note-columns:1.75rem_minmax(0,1fr)]">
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
        {NOTES.map((note, row) => {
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
                          step={step}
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
