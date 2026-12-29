import type { ReactNode } from "react";
import { Poster } from "@/features/poster/components/Poster";
import { TallPoster } from "@/features/poster/components/TallPoster";
import { useBeatStore } from "@/store/beatStore";
import { TopBar } from "./TopBar";

interface AccountLayoutProps {
  title: string;
  children: ReactNode;
}

/** The form, next to the beat that the account is for. */
export const AccountLayout = ({ title, children }: AccountLayoutProps): ReactNode => {
  const pattern = useBeatStore((state) => state.pattern);

  return (
    <div className="grid gap-x-10 gap-y-4 text-[1.0625rem] md:min-h-dvh md:grid-cols-2 md:grid-rows-[auto_1fr]">
      <header className="mx-auto w-full max-w-130 px-4 pt-4 sm:px-8">
        <TopBar />
      </header>
      <Poster pattern={pattern} className="h-32 w-full md:hidden" />
      <TallPoster
        pattern={pattern}
        className="h-dvh max-md:hidden md:sticky md:top-0 md:col-start-1 md:row-span-2 md:row-start-1"
      />
      <main className="mx-auto grid w-full max-w-130 gap-5 px-4 pb-8 sm:px-8 md:self-center">
        <h1
          tabIndex={-1}
          className="text-[clamp(2.5rem,5.4vw,4.5rem)] leading-[0.92] font-extrabold tracking-[-0.045em]"
        >
          {title}
        </h1>
        {children}
      </main>
    </div>
  );
};
