import type { ReactNode } from "react";
import type { SaveStatus } from "@/features/projects/types";
import type { RoomStatus } from "@/features/rooms/types";

interface SaveStatusTextProps {
  nameStatus: SaveStatus;
  roomStatus: RoomStatus;
  hasUnsavedChanges: boolean;
}

type Message = Exclude<SaveStatus, "deleted"> | "reconnecting" | "ended";

const MESSAGES: Record<Message, ReactNode> = {
  saved: "Saved",
  saving: "Saving",
  failed: "Not saved, trying again",
  reconnecting: "Reconnecting",
  // In another tab, because the changes are in this one. It saves them once there is a session.
  signedOut: (
    <>
      Not saved,{" "}
      <a
        href="/sign-in"
        target="_blank"
        rel="noreferrer"
        className="underline decoration-2 underline-offset-4"
      >
        sign in again
      </a>
    </>
  ),
  // A notice under the title says why.
  ended: "Not saved",
};

/** The one that matters most, because a beat is saved in two ways: its name, and the rest in its room. */
const getMessage = ({
  nameStatus,
  roomStatus,
  hasUnsavedChanges,
}: SaveStatusTextProps): Message => {
  if (roomStatus === "signedOut" || nameStatus === "signedOut") return "signedOut";
  if (roomStatus === "lost")
    return hasUnsavedChanges || nameStatus !== "saved" ? "failed" : "reconnecting";
  if (roomStatus !== "open" && roomStatus !== "connecting") return "ended";
  if (nameStatus === "deleted") return "ended";
  return nameStatus === "saved" && hasUnsavedChanges ? "saving" : nameStatus;
};

export const SaveStatusText = (props: SaveStatusTextProps): ReactNode => (
  <output className="flex min-h-11.5 items-center font-semibold">
    <span>{MESSAGES[getMessage(props)]}</span>
  </output>
);
