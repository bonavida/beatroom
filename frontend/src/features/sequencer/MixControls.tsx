import type { ReactNode } from "react";
import { getMix, type MelodyTrackId, type TrackId } from "@/pattern/pattern";
import { useSequencerStore } from "./store";
import { TRACK_LABELS } from "./tracks";

const VOLUME_PERCENT = 100;

interface MuteIconProps {
  isMuted: boolean;
}

const MuteIcon = ({ isMuted }: MuteIconProps) => (
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    className="size-5.5 fill-none stroke-current stroke-[2.4] [stroke-linecap:round] [stroke-linejoin:round]"
  >
    <path className="fill-current" d="M4 9v6h4l5 4V5L8 9z" />
    <path d={isMuted ? "M17 9.5l5 5m0-5l-5 5" : "M17 8.5a5 5 0 0 1 0 7"} />
  </svg>
);

interface MixControlsProps {
  trackId: TrackId | MelodyTrackId;
}

/** Volume and mute of a track. They have no box of their own, so each place lays them out. */
export const MixControls = ({ trackId }: MixControlsProps): ReactNode => {
  const { volume, muted } = useSequencerStore(({ pattern }) => getMix(pattern, trackId));
  const setVolume = useSequencerStore((state) => state.setVolume);
  const toggleMuted = useSequencerStore((state) => state.toggleMuted);
  const label = TRACK_LABELS[trackId];

  return (
    <>
      <input
        type="range"
        aria-label={`${label} volume`}
        min={0}
        max={VOLUME_PERCENT}
        value={Math.round(volume * VOLUME_PERCENT)}
        onChange={({ target }) => setVolume(trackId, target.valueAsNumber / VOLUME_PERCENT)}
        className="w-full min-w-0"
      />
      <button
        type="button"
        aria-label={`Mute ${label}`}
        aria-pressed={muted}
        onClick={() => toggleMuted(trackId)}
        className="grid h-10 min-w-8 place-items-center sm:h-8.5"
      >
        <MuteIcon isMuted={muted} />
      </button>
    </>
  );
};
