import type { ReactNode } from "react";
import { BUTTON_CLASSES, QUIET_BUTTON_CLASSES, TEXT_LINK_CLASSES } from "@/components/constants";
import { Dialog } from "@/components/Dialog";
import { useShareProject, useStopSharing } from "@/features/projects/api";
import type { Project } from "@/features/projects/types";
import { ShareLink } from "./ShareLink";

interface ShareDialogProps {
  project: Project;
  onClose: () => void;
}

export const ShareDialog = ({
  project: { id, shareToken },
  onClose,
}: ShareDialogProps): ReactNode => {
  const share = useShareProject(id);
  const stop = useStopSharing(id);
  const isPending = share.isPending || stop.isPending;

  return (
    <Dialog
      title={shareToken ? "Anyone with the link can listen" : "Share this beat"}
      onClose={onClose}
    >
      {shareToken ? (
        <>
          <p>
            They see the poster and play the beat, but cannot change it. The link always shows your
            latest version.
          </p>
          <ShareLink shareToken={shareToken} />
          <div className="flex justify-between">
            <button
              type="button"
              aria-disabled={isPending}
              onClick={() => !isPending && stop.mutate()}
              className={TEXT_LINK_CLASSES}
            >
              Turn off the link
            </button>
            <button type="button" onClick={onClose} className={TEXT_LINK_CLASSES}>
              Done
            </button>
          </div>
        </>
      ) : (
        <>
          <p>
            Create a link that anyone can open, without an account. They can listen, but not change
            it.
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              aria-disabled={isPending}
              onClick={() => !isPending && share.mutate()}
              className={BUTTON_CLASSES}
            >
              Create link
            </button>
            <button type="button" onClick={onClose} className={QUIET_BUTTON_CLASSES}>
              Not now
            </button>
          </div>
        </>
      )}
      <div role="alert" className="font-bold empty:hidden">
        {(share.isError || stop.isError) && "It did not work. Try again in a moment."}
      </div>
    </Dialog>
  );
};
