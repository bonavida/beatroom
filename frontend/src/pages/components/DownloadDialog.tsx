import { type ReactNode, useState } from "react";
import { TEXT_LINK_CLASSES } from "@/components/constants";
import { Dialog } from "@/components/Dialog";
import { PosterPreview } from "@/features/poster/components/PosterPreview";
import { createPosterImage } from "@/features/poster/utils/posterImage";
import { getBeatName } from "@/pages/utils/beatName";
import { useBeatStore } from "@/store/beatStore";
import { DownloadItem } from "./DownloadItem";

interface DownloadDialogProps {
  /** Empty for a beat without one. */
  name: string;
  onClose: () => void;
}

export const DownloadDialog = ({ name, onClose }: DownloadDialogProps): ReactNode => {
  // As it was when this opened, so that what is saved is what is shown while others change the beat.
  const [pattern] = useState(() => useBeatStore.getState().pattern);
  const beatName = getBeatName(name, pattern);

  return (
    <Dialog title="Take it with you" onClose={onClose}>
      <div className="grid grid-cols-[2fr_3fr] items-start gap-4 sm:gap-6">
        <PosterPreview pattern={pattern} name={beatName} />
        <DownloadItem
          title="Poster"
          detail="An image, ready to print."
          busyLabel="Drawing"
          fileName={`${beatName}.png`}
          createFile={() => createPosterImage(pattern, beatName)}
        />
      </div>
      <button type="button" onClick={onClose} className={`justify-self-end ${TEXT_LINK_CLASSES}`}>
        Done
      </button>
    </Dialog>
  );
};
