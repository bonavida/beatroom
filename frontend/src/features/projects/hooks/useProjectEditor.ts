import { useQueryClient } from "@tanstack/react-query";
import { useBlocker } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useState } from "react";
import { updateProject } from "@/features/projects/api";
import { LEAVE_QUESTION, LEAVE_TIMEOUT } from "@/features/projects/constants";
import type { Project, ProjectChanges, SaveStatus } from "@/features/projects/types";
import { createAutosave } from "@/features/projects/utils/autosave";
import { useBeatStore } from "@/store/beatStore";

interface ProjectEditor {
  name: string;
  rename: (name: string) => void;
  status: SaveStatus;
}

const wait = (delay: number) => new Promise<void>((resolve) => setTimeout(resolve, delay));

/** Opens a project in the sequencer, and saves what changes until leaving the page. */
export const useProjectEditor = (project: Project): ProjectEditor => {
  const queryClient = useQueryClient();
  // As it was when it was opened. From then on, the newest version is the one on screen.
  const [{ id, name: initialName, pattern: initialPattern }] = useState(project);
  const [name, setName] = useState(initialName);
  const [status, setStatus] = useState<SaveStatus>("saved");
  const [autosave] = useState(() =>
    createAutosave<ProjectChanges>((changes) => updateProject(queryClient, id, changes), setStatus),
  );

  // Before the first paint, which would show the draft.
  useLayoutEffect(() => {
    const { openProject, openDraft } = useBeatStore.getState();
    openProject(initialPattern);
    const unsubscribe = useBeatStore.subscribe(({ pattern }, previous) => {
      if (pattern !== previous.pattern) autosave.change({ pattern });
    });

    return () => {
      unsubscribe();
      autosave.stop();
      openDraft();
    };
  }, [initialPattern, autosave]);

  // Phones often close a page in the background without any other notice.
  useEffect(() => {
    const saveWhenHidden = () => {
      if (document.visibilityState === "hidden") void autosave.flush();
    };
    document.addEventListener("visibilitychange", saveWhenHidden);
    return () => document.removeEventListener("visibilitychange", saveWhenHidden);
  }, [autosave]);

  useBlocker({
    shouldBlockFn: async () => {
      await Promise.race([autosave.flush(), wait(LEAVE_TIMEOUT)]);
      return !autosave.isSaved() && !window.confirm(LEAVE_QUESTION);
    },
    enableBeforeUnload: () => !autosave.isSaved(),
  });

  const rename = (newName: string) => {
    setName(newName);
    if (newName.trim()) autosave.change({ name: newName.trim() });
  };

  return { name, rename, status };
};
