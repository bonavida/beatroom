import type { ReactNode } from "react";
import type { SaveStatus } from "@/features/projects/types";

interface SaveStatusTextProps {
  status: SaveStatus;
}

const MESSAGES: Record<SaveStatus, ReactNode> = {
  saved: "Saved",
  saving: "Saving",
  failed: "Not saved, trying again",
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
};

export const SaveStatusText = ({ status }: SaveStatusTextProps): ReactNode => (
  <output className="flex min-h-11.5 items-center font-semibold">
    <span>{MESSAGES[status]}</span>
  </output>
);
