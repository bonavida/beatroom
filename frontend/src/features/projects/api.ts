import {
  type QueryClient,
  queryOptions,
  useMutation,
  type UseMutationResult,
  useQueryClient,
} from "@tanstack/react-query";
import { api } from "@/api/client";
import { checkDone, getData } from "@/api/request";
import type { components } from "@/api/schema";
import type { Pattern } from "@/pattern/types";
import { PROJECTS_STALE_TIME, SAVE_TIMEOUT } from "./constants";
import type { LinkKind, NewProject, Project, SoundChoice } from "./types";

const PROJECT_KEY = ["project"] as const;

// oxlint-disable-next-line typescript/explicit-module-boundary-types -- the inferred type has the data
export const projectsQuery = () =>
  queryOptions({
    queryKey: ["projects"],
    queryFn: async () => getData(await api.GET("/api/projects")),
    staleTime: PROJECTS_STALE_TIME,
  });

// oxlint-disable-next-line typescript/explicit-module-boundary-types -- the inferred type has the data
export const projectQuery = (projectId: string) =>
  queryOptions({
    queryKey: [...PROJECT_KEY, projectId],
    queryFn: async () =>
      getData(
        await api.GET("/api/projects/{project_id}", {
          params: { path: { project_id: projectId } },
        }),
      ),
    staleTime: PROJECTS_STALE_TIME,
  });

/** What anyone with the link can see. Always asked for again, because its owner can change it. */
// oxlint-disable-next-line typescript/explicit-module-boundary-types -- the inferred type has the data
export const sharedProjectQuery = (shareToken: string) =>
  queryOptions({
    queryKey: ["shared", shareToken],
    queryFn: async () =>
      getData(
        await api.GET("/api/shared/{share_token}", {
          params: { path: { share_token: shareToken } },
        }),
      ),
  });

/** The same data. The generated type only differs in that its lists could be changed. */
const toBody = (pattern: Pattern) => pattern as components["schemas"]["Pattern"];

/** Every change makes a project the last edited, which is the first of the list. */
const remember = (queryClient: QueryClient, project: Project) => {
  queryClient.setQueryData(projectQuery(project.id).queryKey, project);
  queryClient.setQueryData(
    projectsQuery().queryKey,
    (projects) => projects && [project, ...projects.filter(({ id }) => id !== project.id)],
  );
};

export const createProject = async (
  queryClient: QueryClient,
  { name, pattern, sounds = {} }: NewProject,
): Promise<Project> => {
  const soundIds = Object.fromEntries(
    Object.entries(sounds).map(([trackId, sound]) => [trackId, sound.id]),
  );
  const project = getData(
    await api.POST("/api/projects", { body: { name, pattern: toBody(pattern), sounds: soundIds } }),
  );
  remember(queryClient, project);
  return project;
};

/** For the wall, because the room may take a second to save the last changes. */
export const rememberPattern = (
  queryClient: QueryClient,
  projectId: string,
  pattern: Pattern,
): void => {
  const project = queryClient.getQueryData(projectQuery(projectId).queryKey);
  if (project) remember(queryClient, { ...project, pattern: toBody(pattern) });
};

export const renameProject = async (
  queryClient: QueryClient,
  projectId: string,
  name: string,
): Promise<void> => {
  const answer = await api.PATCH("/api/projects/{project_id}", {
    params: { path: { project_id: projectId } },
    body: { name },
    signal: AbortSignal.timeout(SAVE_TIMEOUT),
    // Lets the browser finish it after the page is closed.
    keepalive: true,
  });
  remember(queryClient, getData(answer));
};

export const useCreateProject = (): UseMutationResult<Project, Error, NewProject> => {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: (project) => createProject(queryClient, project) });
};

export const useRenameProject = (projectId: string): UseMutationResult<void, Error, string> => {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: (name) => renameProject(queryClient, projectId, name) });
};

export const useDeleteProject = (projectId: string): UseMutationResult<void, Error, void> => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () =>
      checkDone(
        await api.DELETE("/api/projects/{project_id}", {
          params: { path: { project_id: projectId } },
        }),
      ),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: projectQuery(projectId).queryKey });
      queryClient.setQueryData(projectsQuery().queryKey, (projects) =>
        projects?.filter(({ id }) => id !== projectId),
      );
    },
  });
};

export const chooseSound = async (
  queryClient: QueryClient,
  { projectId, trackId, soundId }: SoundChoice,
): Promise<void> => {
  const path = { project_id: projectId, track: trackId };
  const answer = soundId
    ? await api.PUT("/api/projects/{project_id}/sounds/{track}", {
        params: { path },
        body: { soundId },
      })
    : await api.DELETE("/api/projects/{project_id}/sounds/{track}", { params: { path } });
  remember(queryClient, getData(answer));
};

/** After something that may have changed any of them, such as deleting a sound. */
export const forgetProjects = async (queryClient: QueryClient): Promise<void> => {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: projectsQuery().queryKey }),
    queryClient.invalidateQueries({ queryKey: PROJECT_KEY }),
  ]);
};

const LINK_PATHS = {
  share: "/api/projects/{project_id}/share",
  invite: "/api/projects/{project_id}/invite",
} as const satisfies Record<LinkKind, string>;

/** Turning a link on or off is not an edit, so the project keeps its place in the list. */
const rememberLinks = (
  queryClient: QueryClient,
  projectId: string,
  links: Partial<Pick<Project, "shareToken" | "inviteToken">>,
) => {
  queryClient.setQueryData(
    projectQuery(projectId).queryKey,
    (project) => project && { ...project, ...links },
  );
  queryClient.setQueryData(projectsQuery().queryKey, (projects) =>
    projects?.map((project) => (project.id === projectId ? { ...project, ...links } : project)),
  );
};

export const useTurnOnLink = (
  projectId: string,
  kind: LinkKind,
): UseMutationResult<Project, Error, void> => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () =>
      getData(await api.PUT(LINK_PATHS[kind], { params: { path: { project_id: projectId } } })),
    onSuccess: ({ shareToken, inviteToken }) =>
      rememberLinks(queryClient, projectId, { shareToken, inviteToken }),
  });
};

export const useTurnOffLink = (
  projectId: string,
  kind: LinkKind,
): UseMutationResult<void, Error, void> => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () =>
      checkDone(
        await api.DELETE(LINK_PATHS[kind], { params: { path: { project_id: projectId } } }),
      ),
    onSuccess: () =>
      rememberLinks(
        queryClient,
        projectId,
        kind === "share" ? { shareToken: null } : { inviteToken: null },
      ),
  });
};
