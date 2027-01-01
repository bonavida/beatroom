import { type ReactNode, type SyntheticEvent, useState } from "react";
import { hasStatus } from "@/api/request";
import { BUTTON_CLASSES, QUIET_BUTTON_CLASSES } from "@/components/constants";
import { PlayIcon } from "@/components/PlayIcon";
import { useAddSound } from "@/features/sounds/api";
import {
  FULL_ACCOUNT_MESSAGE,
  MAX_NAME_LENGTH,
  NO_ROOM_MESSAGE,
} from "@/features/sounds/constants";
import { useListening } from "@/features/sounds/hooks/useListening";
import type { Cut, NewSound, TrackSound } from "@/features/sounds/types";
import { createCut } from "@/features/sounds/utils/cut";
import {
  createSoundBuffer,
  cutSamples,
  findLoudestHit,
  getSeconds,
} from "@/features/sounds/utils/samples";
import type { SoundInfo } from "@/store/types";
import { CutEditor } from "./CutEditor";

interface SoundEditorProps {
  /** All the audio, with an idea for the name. */
  source: NewSound;
  track: TrackSound;
  onAdded: (sound: SoundInfo) => void;
  onCancel: () => void;
}

const NEW_SOUND_ID = "new";

const getErrorMessage = (error: Error) => {
  if (hasStatus(error, 409)) return FULL_ACCOUNT_MESSAGE;
  if (hasStatus(error, 507)) return NO_ROOM_MESSAGE;
  return "It could not be saved. Try again in a moment.";
};

export const SoundEditor = ({ source, track, onAdded, onCancel }: SoundEditorProps): ReactNode => {
  const { samples } = source;
  const [name, setName] = useState(source.name);
  const [cut, setCut] = useState(() => createCut(getSeconds(samples), findLoudestHit(samples)));
  const { playingId, toggle, stop } = useListening();
  const { mutate, isPending, error } = useAddSound();
  const isPlaying = playingId === NEW_SOUND_ID;

  const change = (newCut: Cut) => {
    stop();
    setCut(newCut);
  };
  const save = (event: SyntheticEvent) => {
    event.preventDefault();
    if (isPending) return;
    mutate({ name: name.trim(), samples: cutSamples(samples, cut) }, { onSuccess: onAdded });
  };

  return (
    <form onSubmit={save} className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <div className="grid gap-2">
        <CutEditor
          samples={samples}
          cut={cut}
          inkClassName={track.inkClassName}
          isPlaying={isPlaying}
          onChange={change}
        />
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => toggle(NEW_SOUND_ID, createSoundBuffer(cutSamples(samples, cut)))}
            className={`gap-2.5 ${QUIET_BUTTON_CLASSES}`}
          >
            <PlayIcon isPlaying={isPlaying} />
            {isPlaying ? "Stop" : "Listen"}
          </button>
          <span className="text-xl font-extrabold tabular-nums">
            {(cut.end - cut.start).toFixed(2)} s
          </span>
        </div>
      </div>
      <div className="grid gap-1.5">
        <label htmlFor="sound-name" className="justify-self-start font-bold">
          Name
        </label>
        <input
          id="sound-name"
          value={name}
          required
          // Anything that is not a space.
          pattern=".*\S.*"
          title="A name to find it later"
          maxLength={MAX_NAME_LENGTH}
          autoComplete="off"
          onChange={({ target }) => setName(target.value)}
          className="bg-empty border-content h-13 w-full border-b-3 px-3.5 text-lg font-medium"
        />
      </div>
      <div className="flex flex-wrap gap-3">
        <button type="submit" aria-disabled={isPending} className={BUTTON_CLASSES}>
          {isPending ? "Saving" : `Use as ${track.name.toLowerCase()}`}
        </button>
        <button type="button" onClick={onCancel} className={QUIET_BUTTON_CLASSES}>
          Cancel
        </button>
      </div>
      <div role="alert" className="font-bold empty:hidden">
        {error && getErrorMessage(error)}
      </div>
    </form>
  );
};
