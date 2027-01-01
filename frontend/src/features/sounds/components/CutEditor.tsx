import { type CSSProperties, type ReactNode, useMemo } from "react";
import { SOUND_SAMPLE_RATE } from "@/audio/constants";
import { CUT_INCREMENT, VIEW_INCREMENT, VISIBLE_SECONDS } from "@/features/sounds/constants";
import type { Cut, Samples } from "@/features/sounds/types";
import { getVisibleSeconds, moveEnd, moveStart, moveView } from "@/features/sounds/utils/cut";
import { getLevels, getSeconds } from "@/features/sounds/utils/samples";
import { Waveform } from "./Waveform";

interface CutEditorProps {
  samples: Samples;
  cut: Cut;
  /** Of the track, for the chosen part. */
  inkClassName: string;
  isPlaying: boolean;
  onChange: (cut: Cut) => void;
}

const BAR_COUNT = 64;
const OVERVIEW_BAR_COUNT = 90;
/** In percent. Any narrower would be hard to take with a finger. */
const MIN_WINDOW_WIDTH = 12;

const sayCut = (seconds: number) => `${seconds.toFixed(2)} seconds`;

/** Chooses which part of some audio to keep, by moving its two ends. */
export const CutEditor = ({
  samples,
  cut,
  inkClassName,
  isPlaying,
  onChange,
}: CutEditorProps): ReactNode => {
  const { start, end, view } = cut;
  const total = getSeconds(samples);
  const visible = getVisibleSeconds(total);
  const viewEnd = view + visible;

  // A file can have millions of samples, and this is drawn again with each move.
  const levels = useMemo(
    () =>
      getLevels(
        samples.subarray(
          Math.round(view * SOUND_SAMPLE_RATE),
          Math.round(viewEnd * SOUND_SAMPLE_RATE),
        ),
        BAR_COUNT,
      ),
    [samples, view, viewEnd],
  );
  const overviewLevels = useMemo(() => getLevels(samples, OVERVIEW_BAR_COUNT), [samples]);

  const isBarChosen = (index: number) => {
    const middle = view + ((index + 0.5) / BAR_COUNT) * visible;
    return middle >= start && middle <= end;
  };
  const isBarVisible = (index: number) => {
    const middle = ((index + 0.5) / OVERVIEW_BAR_COUNT) * total;
    return middle >= view && middle <= viewEnd;
  };
  const getPercent = (seconds: number) => `${((seconds - view) / visible) * 100}%`;
  const edgeProps = {
    min: view,
    max: viewEnd,
    step: CUT_INCREMENT,
    className: "sound-slider sound-edge",
  };

  return (
    <div className="grid gap-2">
      <div
        className="bg-empty outline-content relative h-34 outline-offset-2 has-focus-visible:outline-3"
        style={{ "--from": getPercent(start), "--to": getPercent(end) } as CSSProperties}
      >
        {/* As wide as the way of the middle of a thumb. */}
        <div className="absolute inset-x-3.5 inset-y-0">
          <Waveform
            levels={levels}
            isChosen={isBarChosen}
            className={`size-full py-3 ${inkClassName}`}
          />
          <div
            aria-hidden="true"
            className="border-content absolute inset-y-0 right-[calc(100%-var(--to))] left-(--from) border-y-3"
          />
          {isPlaying && (
            <div
              aria-hidden="true"
              className="bg-content animate-listen absolute inset-y-0 w-0.75"
              style={{ animationDuration: `${end - start}s` }}
            />
          )}
        </div>
        <input
          {...edgeProps}
          type="range"
          aria-label="Start"
          aria-valuetext={sayCut(start)}
          value={start}
          onChange={({ target }) => onChange(moveStart(cut, total, target.valueAsNumber))}
        />
        <input
          {...edgeProps}
          type="range"
          aria-label="End"
          aria-valuetext={sayCut(end)}
          value={end}
          onChange={({ target }) => onChange(moveEnd(cut, total, target.valueAsNumber))}
        />
      </div>
      {total > VISIBLE_SECONDS && (
        <div
          className="bg-empty relative h-10"
          style={
            {
              "--window": `${Math.max(MIN_WINDOW_WIDTH, (visible / total) * 100)}%`,
            } as CSSProperties
          }
        >
          <Waveform
            levels={overviewLevels}
            isChosen={isBarVisible}
            className="fill-content absolute inset-0 size-full py-1.5"
          />
          <input
            type="range"
            aria-label="Part of the audio"
            aria-valuetext={`${view.toFixed(1)} to ${viewEnd.toFixed(1)} seconds`}
            min={0}
            max={total - visible}
            step={VIEW_INCREMENT}
            value={view}
            onChange={({ target }) => onChange(moveView(cut, total, target.valueAsNumber))}
            className="sound-slider sound-window"
          />
        </div>
      )}
    </div>
  );
};
