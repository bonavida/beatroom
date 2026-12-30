import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { BUTTON_CLASSES, QUIET_BUTTON_CLASSES } from "@/components/constants";
import { MessageLayout } from "./components/MessageLayout";
import { usePageTitle } from "./hooks/usePageTitle";

interface FullRoomPageProps {
  onRetry: () => void;
}

export const FullRoomPage = ({ onRetry }: FullRoomPageProps): ReactNode => {
  usePageTitle("Full");

  return (
    <MessageLayout title="This beat is full.">
      <p className="grid gap-1 sm:text-xl">
        <span>There are already 8 people making it.</span>{" "}
        <span>Try again in a moment, or make your own.</span>
      </p>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={onRetry} className={BUTTON_CLASSES}>
          Try again
        </button>
        <Link to="/" className={QUIET_BUTTON_CLASSES}>
          Make a beat
        </Link>
      </div>
    </MessageLayout>
  );
};
