import { useSuspenseQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { type ReactNode, useEffect, useRef } from "react";
import { hasStatus } from "@/api/request";
import { BUTTON_CLASSES, TITLE_CLASSES } from "@/components/constants";
import { AccountLine } from "@/features/auth/components/AccountLine";
import { Poster } from "@/features/poster/components/Poster";
import { getPosterNumber } from "@/features/poster/utils/posterNumber";
import { projectsQuery, useCreateProject } from "@/features/projects/api";
import { ProjectCard } from "@/features/projects/components/ProjectCard";
import { LIMIT_MESSAGE } from "@/features/projects/constants";
import { createPattern } from "@/pattern/createPattern";
import { TopBar } from "./components/TopBar";
import { usePageTitle } from "./hooks/usePageTitle";

export const MyBeatsPage = (): ReactNode => {
  usePageTitle("My beats");
  const navigate = useNavigate();
  const { data: projects } = useSuspenseQuery(projectsQuery());
  const { mutate: create, isPending, error } = useCreateProject();

  // The focus was on a poster that is gone.
  const heading = useRef<HTMLHeadingElement>(null);
  const previousCount = useRef(projects.length);
  useEffect(() => {
    if (projects.length < previousCount.current) heading.current?.focus();
    previousCount.current = projects.length;
  }, [projects.length]);

  const createBeat = () => {
    if (isPending) return;
    create(
      { name: "New beat", pattern: createPattern() },
      {
        onSuccess: ({ id }) =>
          void navigate({ to: "/beats/$projectId", params: { projectId: id } }),
      },
    );
  };
  const newBeatButton = (
    <button type="button" aria-disabled={isPending} onClick={createBeat} className={BUTTON_CLASSES}>
      New beat
    </button>
  );

  return (
    <div className="mx-auto grid max-w-310 gap-3 px-4 py-4 text-[1.0625rem] sm:px-[3vw]">
      <header>
        <TopBar />
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
          <h1 ref={heading} tabIndex={-1} className={TITLE_CLASSES}>
            My beats
          </h1>
          {projects.length > 0 && newBeatButton}
        </div>
        <AccountLine onSignOut={() => navigate({ to: "/" })} />
        <div role="alert">
          {error && (
            <p className="bg-content text-ground mt-2 px-3.5 py-3 font-bold">
              {hasStatus(error, 409)
                ? LIMIT_MESSAGE
                : "The beat could not be created. Try again in a moment."}
            </p>
          )}
        </div>
      </header>
      <main>
        {projects.length === 0 ? (
          <div className="grid justify-items-start gap-5 border-t-3 py-10">
            <p className="grid gap-1 text-[clamp(1.625rem,5vw,3rem)] leading-none font-extrabold tracking-[-0.04em]">
              <span>The wall is empty.</span> <span>Your first beat goes here.</span>
            </p>
            {newBeatButton}
          </div>
        ) : (
          <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                poster={<Poster pattern={project.pattern} className="aspect-2/1 w-full" />}
                posterNumber={getPosterNumber(project.pattern)}
              />
            ))}
          </ul>
        )}
      </main>
    </div>
  );
};
