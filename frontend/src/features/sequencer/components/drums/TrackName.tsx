import type { ReactNode } from "react";

interface TrackNameProps {
  name: string;
  /** Of the sound that it plays instead of the one of its kit. */
  soundName?: string;
  /** Opens the choice of its sound. Guests do not have it. */
  onOpen?: () => void;
}

export const TrackName = ({ name, soundName, onOpen }: TrackNameProps): ReactNode => {
  const linkClasses = onOpen ? "underline decoration-2 underline-offset-3" : "";
  const text = soundName ? (
    <>
      <span className="truncate leading-[1.15] font-semibold">{name}</span>
      <span className={`truncate text-[0.9375rem] leading-[1.15] ${linkClasses}`}>{soundName}</span>
    </>
  ) : (
    <span className={`leading-none font-semibold ${linkClasses}`}>{name}</span>
  );

  // The controls of the track already say its name, so it is only read for its sound.
  if (!onOpen)
    return (
      <div aria-hidden={!soundName} className="grid min-w-0">
        {text}
      </div>
    );

  return (
    <button
      type="button"
      aria-label={`${name}, sound: ${soundName ?? "the kit"}`}
      onClick={onOpen}
      className="grid h-10 min-w-0 content-center text-left sm:h-8.5"
    >
      {text}
    </button>
  );
};
