import { useRouter } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { BUTTON_CLASSES } from "@/components/constants";
import { MessageLayout } from "./components/MessageLayout";
import { usePageTitle } from "./hooks/usePageTitle";

interface ErrorPageProps {
  /** Loads the page again unless there is something better. */
  onRetry?: () => void;
}

export const ErrorPage = ({ onRetry }: ErrorPageProps): ReactNode => {
  usePageTitle("Not available");
  const router = useRouter();

  return (
    <MessageLayout title="This page did not load.">
      <p className="sm:text-xl">Check your connection, or try again in a moment.</p>
      <button
        type="button"
        onClick={onRetry ?? (() => void router.invalidate())}
        className={BUTTON_CLASSES}
      >
        Try again
      </button>
    </MessageLayout>
  );
};
