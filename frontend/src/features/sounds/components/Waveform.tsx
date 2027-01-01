import type { ReactNode } from "react";

interface WaveformProps {
  /** How loud each part is, from 0 to 1. */
  levels: readonly number[];
  /** Which bars are in color. Without it, all of them. */
  isChosen?: (index: number) => boolean;
  className: string;
}

const HEIGHT = 100;
const BAR_WIDTH = 0.72;
/** So that silence is a line, and not a gap. */
const MIN_BAR_HEIGHT = 3;

/** The loudness of a sound, as printed bars. The loudest one takes the whole height. */
export const Waveform = ({
  levels,
  isChosen = () => true,
  className,
}: WaveformProps): ReactNode => {
  const highest = Math.max(...levels);
  const bars = levels.map((level, index) => {
    const height = Math.max(MIN_BAR_HEIGHT, (level / highest) * HEIGHT || 0);
    const path = `M${index} ${(HEIGHT - height) / 2}h${BAR_WIDTH}v${height}h-${BAR_WIDTH}z`;
    return { path, isInColor: isChosen(index) };
  });
  const join = (isInColor: boolean) =>
    bars
      .filter((bar) => bar.isInColor === isInColor)
      .map(({ path }) => path)
      .join("");

  return (
    <svg
      viewBox={`0 0 ${levels.length} ${HEIGHT}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      className={className}
    >
      <path d={join(true)} />
      <path d={join(false)} className="fill-content opacity-25" />
    </svg>
  );
};
