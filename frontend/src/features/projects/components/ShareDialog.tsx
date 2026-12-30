import type { ReactNode } from "react";
import { TEXT_LINK_CLASSES } from "@/components/constants";
import { Dialog } from "@/components/Dialog";
import type { Project } from "@/features/projects/types";
import { LinkSetting } from "./LinkSetting";

interface ShareDialogProps {
  project: Project;
  onClose: () => void;
}

export const ShareDialog = ({
  project: { id, shareToken, inviteToken },
  onClose,
}: ShareDialogProps): ReactNode => (
  <Dialog title="Share this beat" onClose={onClose}>
    <LinkSetting
      title="Make it together"
      projectId={id}
      kind="invite"
      path={inviteToken && `/join/${inviteToken}`}
    >
      {inviteToken
        ? "Whoever opens it changes the beat with you, up to 8 people at once. Turning it off takes them out."
        : "Whoever has the link changes the beat with you, live and without an account."}
    </LinkSetting>
    <LinkSetting
      title="Just listen"
      projectId={id}
      kind="share"
      path={shareToken && `/shared/${shareToken}`}
    >
      They see the poster and play your latest version, but cannot change it.
    </LinkSetting>
    <button type="button" onClick={onClose} className={`justify-self-end ${TEXT_LINK_CLASSES}`}>
      Done
    </button>
  </Dialog>
);
