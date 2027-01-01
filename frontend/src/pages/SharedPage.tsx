import { Link, useLoaderData, useParams } from "@tanstack/react-router";
import { type ReactNode, useLayoutEffect } from "react";
import { TEXT_LINK_CLASSES } from "@/components/constants";
import { Poster } from "@/features/poster/components/Poster";
import { PosterNumber } from "@/features/poster/components/PosterNumber";
import { TallPoster } from "@/features/poster/components/TallPoster";
import { PlayButton } from "@/features/sequencer/components/transport/PlayButton";
import { useStopOnLeave } from "@/features/sequencer/hooks/useStopOnLeave";
import { useTrackSounds } from "@/features/sounds/hooks/useTrackSounds";
import { useBeatStore } from "@/store/beatStore";
import { usePlayhead } from "@/store/usePlayhead";
import { DownloadButton } from "./components/DownloadButton";
import { TopBar } from "./components/TopBar";
import { usePageTitle } from "./hooks/usePageTitle";

/** The beat of someone else, to look at and listen to. Nothing here can change it. */
export const SharedPage = (): ReactNode => {
  const { name, pattern, sounds } = useLoaderData({ from: "/shared/$shareToken" });
  const { shareToken } = useParams({ from: "/shared/$shareToken" });
  usePageTitle(name);
  usePlayhead();
  useStopOnLeave();
  useTrackSounds(sounds, { type: "shared", token: shareToken });

  // Before the first paint, for the number, which would be the one of the draft.
  useLayoutEffect(() => {
    const { openProject, openDraft } = useBeatStore.getState();
    openProject(pattern);
    return openDraft;
  }, [pattern]);

  return (
    <div className="mx-auto flex min-h-dvh max-w-400 flex-col px-4 py-4 text-[1.0625rem] sm:px-[3vw]">
      <header>
        <TopBar />
      </header>
      <main className="flex flex-1 flex-col gap-4">
        <Poster pattern={pattern} className="min-h-40 w-full flex-1 max-sm:hidden" />
        <TallPoster pattern={pattern} className="min-h-80 flex-1 sm:hidden" />
        <div className="flex items-end justify-between gap-x-6 gap-y-4 max-sm:flex-col max-sm:items-stretch">
          <h1
            tabIndex={-1}
            className="min-w-0 pb-[0.15em] text-[clamp(2.5rem,10vw,8rem)] leading-[0.88] font-extrabold tracking-[-0.05em] text-balance wrap-anywhere"
          >
            {name}
          </h1>
          <div className="flex shrink-0 flex-col gap-2 sm:items-end">
            <PosterNumber />
            <div className="flex items-center gap-4 max-sm:justify-between">
              <Link to="/" className={TEXT_LINK_CLASSES}>
                Make your own
              </Link>
              <div className="flex gap-2">
                <DownloadButton name={name} />
                <PlayButton />
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
