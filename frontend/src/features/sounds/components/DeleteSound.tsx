import type { ReactNode } from "react";
import { BUTTON_CLASSES, QUIET_BUTTON_CLASSES } from "@/components/constants";
import { useDeleteSound } from "@/features/sounds/api";
import type { OwnSound } from "@/features/sounds/types";

interface DeleteSoundProps {
  sound: OwnSound;
  onDeleted: () => void;
  onCancel: () => void;
}

const describeUse = (projectCount: number) => {
  if (projectCount === 0) return "No beat uses it.";
  return projectCount === 1
    ? "1 beat uses it, and will go back to the sound of its kit."
    : `${projectCount} beats use it, and will go back to the sound of their kit.`;
};

export const DeleteSound = ({
  sound: { id, projectCount },
  onDeleted,
  onCancel,
}: DeleteSoundProps): ReactNode => {
  const { mutate, isPending, isError } = useDeleteSound(id);

  return (
    <>
      <p>{describeUse(projectCount)} This cannot be undone.</p>
      <div className="flex gap-3">
        <button
          type="button"
          aria-disabled={isPending}
          onClick={() => !isPending && mutate(undefined, { onSuccess: onDeleted })}
          className={BUTTON_CLASSES}
        >
          {isPending ? "Deleting" : "Delete"}
        </button>
        <button type="button" onClick={onCancel} className={QUIET_BUTTON_CLASSES}>
          Keep it
        </button>
      </div>
      <div role="alert" className="font-bold empty:hidden">
        {isError && "It could not be deleted. Try again in a moment."}
      </div>
    </>
  );
};
