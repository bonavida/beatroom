import { Link } from "@tanstack/react-router";
import { type ReactNode, useRef, useState } from "react";
import { hasStatus } from "@/api/request";
import { useCreateProject, useRenameProject } from "@/features/projects/api";
import { LIMIT_MESSAGE } from "@/features/projects/constants";
import type { Project } from "@/features/projects/types";
import { getCopyName } from "@/features/projects/utils/projectName";
import { DeleteDialog } from "./DeleteDialog";
import { ProjectMenu } from "./ProjectMenu";
import { RenameField } from "./RenameField";
import { ShareDialog } from "./ShareDialog";

interface ProjectCardProps {
  project: Project;
  poster: ReactNode;
  posterNumber: string;
}

const getMessage = (renameError: Error | null, copyError: Error | null) => {
  if (hasStatus(copyError, 409)) return LIMIT_MESSAGE;
  if (copyError) return "It could not be duplicated. Try again in a moment.";
  return renameError && "It could not be renamed. Try again in a moment.";
};

/** The link covers the whole card, except for the menu. */
export const ProjectCard = ({ project, poster, posterNumber }: ProjectCardProps): ReactNode => {
  const menuButton = useRef<HTMLButtonElement>(null);
  const [openAction, setOpenAction] = useState<"rename" | "share" | "delete">();
  const rename = useRenameProject(project.id);
  const copy = useCreateProject();
  const name = rename.isPending ? rename.variables : project.name;

  const duplicate = () =>
    copy.mutate({ name: getCopyName(name), pattern: project.pattern, sounds: project.sounds });
  const finishRenaming = () => {
    setOpenAction(undefined);
    menuButton.current?.focus();
  };

  return (
    <li className="group relative grid content-start gap-2.5 border-t-3 pt-2">
      {poster}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          {openAction === "rename" ? (
            <RenameField name={name} onRename={rename.mutate} onClose={finishRenaming} />
          ) : (
            <h2 className="text-[1.625rem] leading-[1.05] font-extrabold tracking-[-0.03em] text-balance wrap-anywhere">
              <Link
                to="/beats/$projectId"
                params={{ projectId: project.id }}
                className="decoration-3 underline-offset-4 group-hover:underline before:absolute before:inset-0"
              >
                {name}
              </Link>
            </h2>
          )}
          <p className="mt-1 font-medium tabular-nums">
            no. {posterNumber}, {project.pattern.tempo} BPM
            {(project.shareToken || project.inviteToken) && ", shared"}
          </p>
        </div>
        <ProjectMenu
          projectName={name}
          button={menuButton}
          actions={{
            Rename: () => setOpenAction("rename"),
            Duplicate: duplicate,
            Share: () => setOpenAction("share"),
            Delete: () => setOpenAction("delete"),
          }}
        />
      </div>
      <div role="alert" className="font-bold empty:hidden">
        {getMessage(rename.error, copy.error)}
      </div>
      {openAction === "share" && (
        <ShareDialog project={project} onClose={() => setOpenAction(undefined)} />
      )}
      {openAction === "delete" && (
        <DeleteDialog project={project} onClose={() => setOpenAction(undefined)} />
      )}
    </li>
  );
};
