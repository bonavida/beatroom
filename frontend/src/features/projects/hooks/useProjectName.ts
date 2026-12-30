import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { renameProject } from "@/features/projects/api";
import type { NewProject, Project, SaveStatus } from "@/features/projects/types";
import { createAutosave } from "@/features/projects/utils/autosave";

interface ProjectName {
  name: string;
  rename: (name: string) => void;
  /** For a name that came from another page, unless this one is changing it. */
  receiveName: (name: string) => void;
  status: SaveStatus;
  /** Saves now what is left. */
  save: () => Promise<boolean>;
  isSaved: () => boolean;
}

/** The name of an open project, which saves itself. */
export const useProjectName = (project: Project): ProjectName => {
  const queryClient = useQueryClient();
  const [name, setName] = useState(project.name);
  const [status, setStatus] = useState<SaveStatus>("saved");
  const [autosave] = useState(() =>
    createAutosave<Pick<NewProject, "name">>(
      (changes) => renameProject(queryClient, project.id, changes.name),
      setStatus,
    ),
  );

  useEffect(() => autosave.stop, [autosave]);

  // Phones often close a page in the background without any other notice.
  useEffect(() => {
    const saveWhenHidden = () => {
      if (document.visibilityState === "hidden") void autosave.flush();
    };
    document.addEventListener("visibilitychange", saveWhenHidden);
    return () => document.removeEventListener("visibilitychange", saveWhenHidden);
  }, [autosave]);

  return {
    name,
    rename: (newName) => {
      setName(newName);
      if (newName.trim()) autosave.change({ name: newName.trim() });
    },
    receiveName: (newName) => {
      // It is saved without the space that someone may have just typed before the next word.
      if (autosave.isSaved())
        setName((current) => (current.trim() === newName ? current : newName));
    },
    status,
    save: autosave.flush,
    isSaved: autosave.isSaved,
  };
};
