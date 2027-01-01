import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLoaderData } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { BUTTON_CLASSES, TEXT_LINK_CLASSES } from "@/components/constants";
import { projectQuery, rememberPattern } from "@/features/projects/api";
import { ShareDialog } from "@/features/projects/components/ShareDialog";
import { useProjectName } from "@/features/projects/hooks/useProjectName";
import type { Project } from "@/features/projects/types";
import { getOwnerTicket } from "@/features/rooms/api";
import { PeopleButton } from "@/features/rooms/components/PeopleButton";
import { useRoom } from "@/features/rooms/hooks/useRoom";
import { useTrackSounds } from "@/features/sounds/hooks/useTrackSounds";
import type { SoundAccess } from "@/features/sounds/types";
import type { TrackId } from "@/pattern/types";
import { BeatNameField } from "./components/BeatNameField";
import { EditorLayout } from "./components/EditorLayout";
import { OWNER_NOTICES } from "./components/roomNotices";
import { SaveStatusText } from "./components/SaveStatusText";
import { TrackSoundDialog } from "./components/TrackSoundDialog";
import { useLeaveGuard } from "./hooks/useLeaveGuard";
import { usePageTitle } from "./hooks/usePageTitle";

interface ProjectEditorProps {
  project: Project;
}

const OWN_SOUNDS: SoundAccess = { type: "account" };

const ProjectEditor = ({ project }: ProjectEditorProps) => {
  const queryClient = useQueryClient();
  const { name, rename, receiveName, ...nameState } = useProjectName(project);
  const room = useRoom({
    pattern: project.pattern,
    getTicket: () => getOwnerTicket(project.id),
    onRename: receiveName,
    sounds: project.sounds,
  });
  useTrackSounds(room.sounds, OWN_SOUNDS);
  const [isSharing, setIsSharing] = useState(false);
  const [openTrack, setOpenTrack] = useState<TrackId>();
  // The project of the loader is from when the page was opened, before sharing it.
  const { data: currentProject = project } = useQuery(projectQuery(project.id));
  usePageTitle(name.trim() || project.name);

  useLeaveGuard({
    save: async () => {
      const [pattern] = await Promise.all([room.waitUntilReceived(), nameState.save()]);
      // After saving the name, whose answer may have an older pattern.
      if (pattern) rememberPattern(queryClient, project.id, pattern);
    },
    isSaved: () => nameState.isSaved() && room.isReceived(),
  });

  return (
    <>
      <EditorLayout
        link={
          <Link to="/beats" className={TEXT_LINK_CLASSES}>
            My beats
          </Link>
        }
        name={name}
        title={<BeatNameField name={name} onChange={rename} isRequired />}
        actions={
          <div className="flex items-center gap-3 sm:gap-4">
            <SaveStatusText
              nameStatus={nameState.status}
              roomStatus={room.status}
              hasUnsavedChanges={room.hasUnsavedChanges}
            />
            <PeopleButton onInvite={() => setIsSharing(true)} />
            <button type="button" onClick={() => setIsSharing(true)} className={BUTTON_CLASSES}>
              Share
            </button>
          </div>
        }
        notice={OWNER_NOTICES[room.status]}
        sounds={room.sounds}
        onOpenSound={setOpenTrack}
      />
      {openTrack && (
        <TrackSoundDialog
          projectId={project.id}
          trackId={openTrack}
          soundId={room.sounds[openTrack]?.id}
          onClose={() => setOpenTrack(undefined)}
        />
      )}
      {isSharing && <ShareDialog project={currentProject} onClose={() => setIsSharing(false)} />}
    </>
  );
};

export const ProjectPage = (): ReactNode => {
  const project = useLoaderData({ from: "/beats/$projectId" });
  return <ProjectEditor key={project.id} project={project} />;
};
