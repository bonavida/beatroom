import type { ReactNode } from "react";
import { MessageLayout } from "./components/MessageLayout";

/** Only when a page takes more than a second. Until then, the previous one stays. */
export const LoadingPage = (): ReactNode => (
  <MessageLayout title="One moment.">
    <output>Loading</output>
  </MessageLayout>
);
