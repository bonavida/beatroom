import { Link, useLoaderData } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { TEXT_LINK_CLASSES } from "@/components/constants";
import { SaveStatusText } from "@/features/projects/components/SaveStatusText";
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
  usePageTitle(name.trim() || project.name);

  return (
    <EditorLayout
      link={
        <Link to="/beats" className={TEXT_LINK_CLASSES}>
          My beats
        </Link>
      }
      name={<BeatNameField name={name} onChange={rename} isRequired />}
      actions={<SaveStatusText status={status} />}
    />
  );
};

export const ProjectPage = (): ReactNode => {
  const project = useLoaderData({ from: "/beats/$projectId" });
  return <ProjectEditor key={project.id} project={project} />;
};
