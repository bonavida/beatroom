import { type ReactNode, useState } from "react";
import { Dialog } from "@/components/Dialog";
import type { NewSound, OwnSound, TrackSound } from "@/features/sounds/types";
import { DeleteSound } from "./DeleteSound";
import { Recorder } from "./Recorder";
import { SoundEditor } from "./SoundEditor";
import { SoundList } from "./SoundList";

interface SoundDialogProps {
  track: TrackSound;
  /** Any beat may have lost it. */
  onDeleted: () => void;
  onClose: () => void;
}

/** What takes the place of the list. */
type Task =
  | { readonly type: "record" }
  | { readonly type: "cut"; readonly source: NewSound }
  | { readonly type: "delete"; readonly sound: OwnSound };

/** Chooses the sound of a track, and adds and deletes those of the account. */
export const SoundDialog = ({ track, onDeleted, onClose }: SoundDialogProps): ReactNode => {
  const [task, setTask] = useState<Task>();
  const goBack = () => setTask(undefined);

  if (task?.type === "record")
    return (
      <Dialog title="Record a sound" onClose={onClose}>
        <Recorder
          onRecorded={(samples) => setTask({ type: "cut", source: { name: "", samples } })}
          onCancel={goBack}
        />
      </Dialog>
    );

  if (task?.type === "cut")
    return (
      <Dialog title="Cut it" onClose={onClose}>
        <SoundEditor
          source={task.source}
          track={track}
          onAdded={({ id }) => {
            track.choose(id);
            goBack();
          }}
          onCancel={goBack}
        />
      </Dialog>
    );

  if (task?.type === "delete")
    return (
      <Dialog title={`Delete “${task.sound.name}”?`} onClose={onClose}>
        <DeleteSound
          sound={task.sound}
          onDeleted={() => {
            onDeleted();
            goBack();
          }}
          onCancel={goBack}
        />
      </Dialog>
    );

  return (
    <Dialog title={track.name} onClose={onClose}>
      <SoundList
        track={track}
        onRecord={() => setTask({ type: "record" })}
        onRead={(source) => setTask({ type: "cut", source })}
        onDelete={(sound) => setTask({ type: "delete", sound })}
        onClose={onClose}
      />
    </Dialog>
  );
};
