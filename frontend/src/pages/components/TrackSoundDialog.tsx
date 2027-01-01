import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { chooseSound, forgetProjects } from "@/features/projects/api";
import type { SoundChoice } from "@/features/projects/types";
import { KIT_LABELS, TRACK_LABELS, TRACK_SHAPES } from "@/features/sequencer/constants";
import { soundsQuery } from "@/features/sounds/api";
import { SoundDialog } from "@/features/sounds/components/SoundDialog";
import type { TrackId } from "@/pattern/types";
import { useBeatStore } from "@/store/beatStore";

interface TrackSoundDialogProps {
  projectId: string;
  trackId: TrackId;
  /** As the room knows it. Nothing with the sound of the kit. */
  soundId?: string;
  onClose: () => void;
}

/** The sounds of the account, for a track of a beat. */
export const TrackSoundDialog = ({
  projectId,
  trackId,
  soundId,
  onClose,
}: TrackSoundDialogProps): ReactNode => {
  const queryClient = useQueryClient();
  const kit = useBeatStore(({ pattern }) => pattern.kit);
  // What was pressed shows at once, and not when the room tells everyone.
  const [choice, setChoice] = useState<Pick<SoundChoice, "soundId">>();
  const { mutate, isError } = useMutation({
    mutationFn: (chosen: Pick<SoundChoice, "soundId">) =>
      chooseSound(queryClient, { projectId, trackId, ...chosen }),
    // Two quick choices arrive in order.
    scope: { id: `sound of ${projectId}` },
    // How many beats use each one.
    onError: () => setChoice(undefined),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: soundsQuery().queryKey }),
  });

  return (
    <SoundDialog
      track={{
        name: TRACK_LABELS[trackId],
        kitName: KIT_LABELS[kit],
        inkClassName: TRACK_SHAPES[trackId].ink,
        soundId: choice ? choice.soundId : soundId,
        choose: (chosenId) => {
          setChoice({ soundId: chosenId });
          mutate({ soundId: chosenId });
        },
        hasFailed: isError,
      }}
      onDeleted={() => {
        setChoice(undefined);
        void forgetProjects(queryClient);
      }}
      onClose={onClose}
    />
  );
};
