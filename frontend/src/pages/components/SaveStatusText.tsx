import type { ReactNode } from "react";
import type { SaveStatus } from "@/features/projects/types";
import type { RoomStatus } from "@/features/rooms/types";

interface SaveStatusTextProps {
  nameStatus: SaveStatus;
  roomStatus: RoomStatus;
  hasUnsavedChanges: boolean;
}

type Message = SaveStatus | Exclude<RoomStatus, "connecting" | "open" | "lost"> | "reconnecting";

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
  deleted: "Not saved, this beat was deleted",
  full: "Not saved, there are already 8 people here",
  removed: "Not saved, the link was turned off",
  outdated: "Not saved, reload the page",
};

/** The one that matters most, because a beat is saved in two ways: its name, and the rest in its room. */
const getMessage = ({
  nameStatus,
  roomStatus,
  hasUnsavedChanges,
}: SaveStatusTextProps): Message => {
  const isRoomWorking = roomStatus === "open" || roomStatus === "connecting";
  if (!isRoomWorking && roomStatus !== "lost") return roomStatus;
  if (nameStatus !== "saved" && nameStatus !== "saving") return nameStatus;
  if (!isRoomWorking) return hasUnsavedChanges ? "failed" : "reconnecting";
  return hasUnsavedChanges ? "saving" : nameStatus;
};

export const SaveStatusText = (props: SaveStatusTextProps): ReactNode => (
  <output className="flex min-h-11.5 items-center font-semibold">
    <span>{MESSAGES[getMessage(props)]}</span>
  </output>
);
