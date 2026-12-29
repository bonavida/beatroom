import { useQuery } from "@tanstack/react-query";
import { Link, useLoaderData } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { BUTTON_CLASSES, TEXT_LINK_CLASSES } from "@/components/constants";
import { projectQuery } from "@/features/projects/api";
import { SaveStatusText } from "@/features/projects/components/SaveStatusText";
import { ShareDialog } from "@/features/projects/components/ShareDialog";
import { useProjectEditor } from "@/features/projects/hooks/useProjectEditor";
import type { Project } from "@/features/projects/types";
import { BeatNameField } from "./components/BeatNameField";
import { EditorLayout } from "./components/EditorLayout";
import { usePageTitle } from "./hooks/usePageTitle";

interface ProjectEditorProps {
  project: Project;
}

const ProjectEditor = ({ project }: ProjectEditorProps) => {
  const { name, rename, status } = useProjectEditor(project);
  const [isSharing, setIsSharing] = useState(false);
  // The project of the loader is from when the page was opened, before sharing it.
  const { data: currentProject = project } = useQuery(projectQuery(project.id));
  usePageTitle(name.trim() || project.name);

  return (
    <>
      <EditorLayout
        link={
          <Link to="/beats" className={TEXT_LINK_CLASSES}>
            My beats
          </Link>
        }
        name={<BeatNameField name={name} onChange={rename} isRequired />}
        actions={
          <div className="flex items-center gap-4">
            <SaveStatusText status={status} />
            <button type="button" onClick={() => setIsSharing(true)} className={BUTTON_CLASSES}>
              Share
            </button>
          </div>
        }
      />
      {isSharing && <ShareDialog project={currentProject} onClose={() => setIsSharing(false)} />}
    </>
  );
};

export const ProjectPage = (): ReactNode => {
  const project = useLoaderData({ from: "/beats/$projectId" });
  return <ProjectEditor key={project.id} project={project} />;
};
