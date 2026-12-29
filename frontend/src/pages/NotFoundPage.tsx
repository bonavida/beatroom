import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { BUTTON_CLASSES } from "@/components/constants";
import { MessageLayout } from "./components/MessageLayout";
import { usePageTitle } from "./hooks/usePageTitle";

export const NotFoundPage = (): ReactNode => {
  usePageTitle("Not found");

  return (
    <MessageLayout title="There is nothing here.">
      <Link to="/" className={BUTTON_CLASSES}>
        Make a beat
      </Link>
    </MessageLayout>
  );
};
