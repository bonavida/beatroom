import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { BUTTON_CLASSES, TEXT_LINK_CLASSES } from "@/components/constants";
import { soundsQuery } from "@/features/sounds/api";
import { FULL_ACCOUNT_MESSAGE, MAX_SOUNDS } from "@/features/sounds/constants";
import { useListening } from "@/features/sounds/hooks/useListening";
import type { NewSound, OwnSound, TrackSound } from "@/features/sounds/types";
import { FilePicker } from "./FilePicker";
import { SoundOption } from "./SoundOption";
import { SoundRow } from "./SoundRow";

interface SoundListProps {
  track: TrackSound;
  onRecord: () => void;
  onRead: (sound: NewSound) => void;
  onDelete: (sound: OwnSound) => void;
  onClose: () => void;
}

export const SoundList = ({
  track,
  onRecord,
  onRead,
  onDelete,
  onClose,
}: SoundListProps): ReactNode => {
  const { data: sounds, isError, refetch } = useQuery(soundsQuery());
  const { playingId, toggle } = useListening();

  return (
    <>
      <fieldset className="grid gap-1">
        <legend className="sr-only">Sound</legend>
        <SoundOption isSelected={!track.soundId} onSelect={() => track.choose()}>
          {track.kitName} kit
        </SoundOption>
        {sounds?.map((sound) => (
          <SoundRow
            key={sound.id}
            sound={sound}
            isSelected={sound.id === track.soundId}
            isPlaying={sound.id === playingId}
            onSelect={() => track.choose(sound.id)}
            onListen={(audio) => toggle(sound.id, audio)}
            onDelete={() => onDelete(sound)}
          />
        ))}
      </fieldset>
      <div role="alert" className="font-bold empty:hidden">
        {track.hasFailed && "The sound could not be changed. Try again in a moment."}
      </div>
      {!sounds && !isError && <p>Loading your sounds</p>}
      {!sounds && isError && (
        <div role="alert">
          <p>Your sounds could not be loaded.</p>
          <button type="button" onClick={() => void refetch()} className={TEXT_LINK_CLASSES}>
            Try again
          </button>
        </div>
      )}
      {sounds && (
        <section aria-label="Add a sound" className="border-content grid gap-3 border-t-3 pt-3">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-xl font-extrabold tracking-[-0.02em]">Add a sound</h3>
            <span>
              {sounds.length} of {MAX_SOUNDS}
            </span>
          </div>
          {sounds.length === 0 && (
            <p>A door, a glass, your keys: anything can be your {track.name.toLowerCase()}.</p>
          )}
          {sounds.length < MAX_SOUNDS ? (
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={onRecord} className={`gap-2.5 ${BUTTON_CLASSES}`}>
                <span aria-hidden="true" className="bg-ink-b size-3.5 rounded-full" />
                Record
              </button>
              <FilePicker onRead={onRead} />
            </div>
          ) : (
            <p>{FULL_ACCOUNT_MESSAGE} Delete one to add another.</p>
          )}
        </section>
      )}
      <button type="button" onClick={onClose} className={`justify-self-end ${TEXT_LINK_CLASSES}`}>
        Done
      </button>
    </>
  );
};
