import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { BUTTON_CLASSES } from "@/components/constants";
import { MessageLayout } from "./components/MessageLayout";
import { usePageTitle } from "./hooks/usePageTitle";

export const BrokenLinkPage = (): ReactNode => {
  usePageTitle("Broken link");

  return (
    <MessageLayout title="This link no longer works.">
      <p className="grid gap-1 sm:text-xl">
        <span>The owner turned it off or deleted the beat.</span>{" "}
        <span>Ask them for a new one, or make your own.</span>
      </p>
      <Link to="/" className={BUTTON_CLASSES}>
        Make a beat
      </Link>
    </MessageLayout>
  );
};
