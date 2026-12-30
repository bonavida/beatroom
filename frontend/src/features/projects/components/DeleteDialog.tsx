import type { ReactNode } from "react";
import { BUTTON_CLASSES, QUIET_BUTTON_CLASSES } from "@/components/constants";
import { Dialog } from "@/components/Dialog";
import { useDeleteProject } from "@/features/projects/api";
import type { Project } from "@/features/projects/types";

interface DeleteDialogProps {
  project: Project;
  onClose: () => void;
}

export const DeleteDialog = ({ project, onClose }: DeleteDialogProps): ReactNode => {
  const { mutate, isPending, isError } = useDeleteProject(project.id);

  return (
    <Dialog title={`Delete “${project.name}”?`} onClose={onClose}>
      <p>
        {(project.shareToken || project.inviteToken) && "Its links will stop working too. "}This
        cannot be undone.
      </p>
      <div className="flex gap-3">
        <button
          type="button"
          aria-disabled={isPending}
          onClick={() => !isPending && mutate()}
          className={BUTTON_CLASSES}
        >
          {isPending ? "Deleting" : "Delete"}
        </button>
        <button type="button" onClick={onClose} className={QUIET_BUTTON_CLASSES}>
          Keep it
        </button>
      </div>
      <div role="alert" className="font-bold empty:hidden">
        {isError && "It could not be deleted. Try again in a moment."}
      </div>
    </Dialog>
  );
};
