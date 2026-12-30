import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { RoomStatus } from "@/features/rooms/types";

type RoomNotices = Readonly<Partial<Record<RoomStatus, ReactNode>>>;

const LINK_CLASSES = "underline decoration-2 underline-offset-4";

const ReloadButton = ({ children }: { children: ReactNode }) => (
  <button type="button" onClick={() => window.location.reload()} className={LINK_CLASSES}>
    {children}
  </button>
);

const ONLY_YOU = (
  <>
    You can keep playing with the beat, but only you see it.{" "}
    <Link to="/" className={LINK_CLASSES}>
      Make your own
    </Link>
  </>
);

/** Why the room will not come back. Losing the connection is not here, because it recovers on its own. */
export const OWNER_NOTICES: RoomNotices = {
  deleted: "This beat was deleted. What you see is not saved anywhere.",
  full: (
    <>
      There are already 8 people here, so your changes are not saved.{" "}
      <ReloadButton>Try again</ReloadButton> when someone leaves.
    </>
  ),
  outdated: (
    <>
      There is a new version of Beatroom. <ReloadButton>Reload the page</ReloadButton> to keep
      saving.
    </>
  ),
};

export const GUEST_NOTICES: RoomNotices = {
  ...OWNER_NOTICES,
  removed: <>The owner turned off the link. {ONLY_YOU}</>,
  // Someone who was offline only finds out that the link is gone, and not why.
  deleted: <>This link no longer works. {ONLY_YOU}</>,
};
