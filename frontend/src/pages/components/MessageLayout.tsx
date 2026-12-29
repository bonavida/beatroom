import type { ReactNode } from "react";
import { TITLE_CLASSES } from "@/components/constants";
import { TopBar } from "./TopBar";

interface MessageLayoutProps {
  title: string;
  children: ReactNode;
}

/** For pages that only have something to say. */
export const MessageLayout = ({ title, children }: MessageLayoutProps): ReactNode => (
  <div className="mx-auto grid max-w-310 gap-3 px-4 py-4 text-[1.0625rem] sm:px-[3vw]">
    <header>
      <TopBar />
    </header>
    <main className="grid justify-items-start gap-5 border-t-3 py-10">
      <h1 tabIndex={-1} className={TITLE_CLASSES}>
        {title}
      </h1>
      {children}
    </main>
  </div>
);
