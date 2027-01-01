import type { ReactNode } from "react";
import { BUTTON_CLASSES, QUIET_BUTTON_CLASSES } from "@/components/constants";
import { Dialog } from "@/components/Dialog";
import { KIT_LABELS, TRACK_LABELS } from "@/features/sequencer/constants";
import type { TrackId } from "@/pattern/types";
import { useBeatStore } from "@/store/beatStore";

interface DraftSoundDialogProps {
  trackId: TrackId;
  onSave: () => void;
  onClose: () => void;
}

/** Sounds belong to an account, so a track of the draft can only have the one of its kit. */
export const DraftSoundDialog = ({
  trackId,
  onSave,
  onClose,
}: DraftSoundDialogProps): ReactNode => {
  const kit = useBeatStore(({ pattern }) => pattern.kit);

  return (
    <Dialog title={TRACK_LABELS[trackId]} onClose={onClose}>
      <p>
        It plays the sound of the {KIT_LABELS[kit]} kit. Save the beat to use a sound of your own
        here.
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onSave} className={BUTTON_CLASSES}>
          Save the beat
        </button>
        <button type="button" onClick={onClose} className={QUIET_BUTTON_CLASSES}>
          Not now
        </button>
      </div>
    </Dialog>
  );
};
