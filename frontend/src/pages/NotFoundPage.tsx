import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { TopBar } from "./components/TopBar";
import { usePageTitle } from "./hooks/usePageTitle";

export const NotFoundPage = (): ReactNode => {
  usePageTitle("Not found");

  return (
    <div className="mx-auto grid max-w-310 gap-3 px-4 py-4 text-[1.0625rem] sm:px-[3vw]">
      <header>
        <TopBar />
      </header>
      <main className="grid justify-items-start gap-5 border-t-3 py-10">
        <h1
          tabIndex={-1}
          className="text-[clamp(2.25rem,8vw,5.25rem)] leading-[0.95] font-extrabold tracking-[-0.045em]"
        >
          There is nothing here.
        </h1>
        <Link
          to="/"
          className="bg-content text-ground inline-flex h-11.5 items-center px-5 text-lg font-bold"
        >
          Make a beat
        </Link>
      </main>
    </div>
  );
};
