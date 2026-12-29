import type { ReactNode } from "react";
import { TRACK_LABELS, VOLUME_PERCENT } from "@/features/sequencer/constants";
import { getMix } from "@/pattern/editPattern";
import type { MelodyTrackId, TrackId } from "@/pattern/types";
import { useBeatStore } from "@/store/beatStore";
import { MuteIcon } from "./MuteIcon";

interface MixControlsProps {
  trackId: TrackId | MelodyTrackId;
}

/** Volume and mute of a track. They have no box of their own, so each place lays them out. */
export const MixControls = ({ trackId }: MixControlsProps): ReactNode => {
  const { volume, muted } = useBeatStore(({ pattern }) => getMix(pattern, trackId));
  const setVolume = useBeatStore((state) => state.setVolume);
  const toggleMuted = useBeatStore((state) => state.toggleMuted);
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
