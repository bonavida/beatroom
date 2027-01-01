import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { PlayIcon } from "@/components/PlayIcon";
import { soundQuery } from "@/features/sounds/api";
import type { OwnSound } from "@/features/sounds/types";
import { getLevels, toSamples } from "@/features/sounds/utils/samples";
import { SoundOption } from "./SoundOption";
import { Waveform } from "./Waveform";

interface SoundRowProps {
  sound: OwnSound;
  isSelected: boolean;
  isPlaying: boolean;
  onSelect: () => void;
  onListen: (audio: AudioBuffer) => void;
  onDelete: () => void;
}

const BAR_COUNT = 24;

/** One of the sounds of the account, to hear it, choose it or delete it. */
export const SoundRow = ({
  sound: { id, name },
  isSelected,
  isPlaying,
  onSelect,
  onListen,
  onDelete,
}: SoundRowProps): ReactNode => {
  const { data: audio } = useQuery(soundQuery({ type: "account" }, id));

  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-1">
      <button
        type="button"
        aria-label={`${isPlaying ? "Stop" : "Listen to"} ${name}`}
        aria-disabled={!audio}
        onClick={() => audio && onListen(audio)}
        className="bg-empty grid size-12 place-items-center aria-disabled:opacity-60"
      >
        <PlayIcon isPlaying={isPlaying} />
      </button>
      <SoundOption isSelected={isSelected} onSelect={onSelect}>
        <span className="min-w-0 flex-1 truncate">{name}</span>
        {audio && (
          <Waveform
            levels={getLevels(toSamples(audio), BAR_COUNT)}
            className="h-7 w-10 shrink-0 fill-current sm:w-20"
          />
        )}
      </SoundOption>
      <button
        type="button"
        aria-label={`Delete ${name}`}
        onClick={onDelete}
        className="bg-empty grid size-12 place-items-center"
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="size-5.5 fill-none stroke-current stroke-[2.4]"
        >
          <path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13" />
        </svg>
      </button>
    </div>
  );
};
