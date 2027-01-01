import { type ReactNode, useState } from "react";
import { createBeatFile, getFileSeconds } from "@/audio/beatFile";
import { TEXT_LINK_CLASSES } from "@/components/constants";
import { Dialog } from "@/components/Dialog";
import { PosterPreview } from "@/features/poster/components/PosterPreview";
import { createPosterImage } from "@/features/poster/utils/posterImage";
import { getBeatName } from "@/pages/utils/beatName";
import type { TrackId } from "@/pattern/types";
import { useBeatStore } from "@/store/beatStore";
import { DownloadItem } from "./DownloadItem";

interface DownloadDialogProps {
  /** Empty for a beat without one. */
  name: string;
  onClose: () => void;
}

/** Read when the file is made, because a sound can arrive after the dialog opens. */
const getSound = (trackId: TrackId) => useBeatStore.getState().trackSounds[trackId];

export const DownloadDialog = ({ name, onClose }: DownloadDialogProps): ReactNode => {
  // As it was when this opened, so that what is saved is what is shown while others change the beat.
  const [pattern] = useState(() => useBeatStore.getState().pattern);
  const beatName = getBeatName(name, pattern);

  return (
    <Dialog title="Take it with you" onClose={onClose}>
      <div className="grid grid-cols-[2fr_3fr] items-start gap-4 sm:gap-6">
        <PosterPreview pattern={pattern} name={beatName} />
        <div className="grid gap-5">
          <DownloadItem
            title="Poster"
            detail="An image, ready to print."
            busyLabel="Drawing"
            fileName={`${beatName}.png`}
            createFile={() => createPosterImage(pattern, beatName)}
          />
          <DownloadItem
            title="Sound"
            detail={`${Math.round(getFileSeconds(pattern))} seconds, as a WAV file.`}
            busyLabel="Mixing"
            fileName={`${beatName}.wav`}
            createFile={() => createBeatFile(pattern, getSound)}
          />
        </div>
      </div>
      <button type="button" onClick={onClose} className={`justify-self-end ${TEXT_LINK_CLASSES}`}>
        Done
      </button>
    </Dialog>
  );
};
