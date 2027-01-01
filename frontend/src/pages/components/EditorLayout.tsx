import type { ComponentProps, ReactNode } from "react";
import { TITLE_CLASSES } from "@/components/constants";
import { Poster } from "@/features/poster/components/Poster";
import { PosterNumber } from "@/features/poster/components/PosterNumber";
import { Sequencer } from "@/features/sequencer/components/Sequencer";
import { useBeatStore } from "@/store/beatStore";
import { DownloadButton } from "./DownloadButton";
import { TopBar } from "./TopBar";

interface EditorLayoutProps extends ComponentProps<typeof Sequencer> {
  link: ReactNode;
  /** What goes in the title, which can be a field. */
  title: ReactNode;
  name: string;
  actions: ReactNode;
  /** Something that went wrong and stays on screen. */
  notice?: ReactNode;
}

/** The same frame for the draft and for a project, so saving the draft only changes the actions. */
export const EditorLayout = ({
  link,
  title,
  name,
  actions,
  notice,
  sounds,
  onOpenSound,
}: EditorLayoutProps): ReactNode => {
  const pattern = useBeatStore((state) => state.pattern);

  return (
    <div className="mx-auto grid max-w-310 gap-3 px-4 py-4 text-[1.0625rem] sm:px-[3vw]">
      <header>
        <TopBar>{link}</TopBar>
        <div className="flex items-end justify-between gap-3 max-sm:flex-col max-sm:items-stretch">
          <h1 tabIndex={-1} className={`min-w-0 flex-1 sm:-mb-[0.6rem] ${TITLE_CLASSES}`}>
            {title}
          </h1>
          <div className="flex gap-x-4 gap-y-2 max-sm:items-center max-sm:justify-between sm:flex-col sm:items-end">
            <PosterNumber />
            <div className="flex items-center gap-2 sm:gap-3">
              {actions}
              <DownloadButton name={name} />
            </div>
          </div>
        </div>
        <div role="alert">
          {notice && (
            <p className="bg-content text-ground mt-4 px-3.5 py-3 font-bold sm:mt-6">{notice}</p>
          )}
        </div>
      </header>
      <main className="grid gap-3">
        <Poster pattern={pattern} className="h-[clamp(6.25rem,18vw,12.5rem)] w-full" />
        <Sequencer sounds={sounds} onOpenSound={onOpenSound} />
      </main>
    </div>
  );
};
