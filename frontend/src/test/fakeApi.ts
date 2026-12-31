import { vi } from "vitest";
import type { NewProject, Project } from "@/features/projects/types";
import { createExamplePattern } from "@/pattern/example";
import { type FakeRooms, startFakeRooms } from "./fakeRooms";

interface FakeApi {
  /** Who is signed in. */
  username: string | null;
  projects: Project[];
  /** What was asked, such as `PATCH /api/projects/1`, with its body. */
  requests: { route: string; body: unknown }[];
  /** Statuses for the routes that have to fail, or 0 for no connection. */
  failures: Record<string, number>;
  rooms: FakeRooms;
}

export const createProjectOf = (id: string, name: string): Project => ({
  id,
  name,
  pattern: createExamplePattern() as Project["pattern"],
  sounds: {},
  shareToken: null,
  inviteToken: null,
  updatedAt: "2026-12-29T10:00:00Z",
});

const respond = (status: number, body?: unknown) =>
  status === 204 ? new Response(null, { status }) : Response.json(body ?? {}, { status });

const answer = (state: FakeApi, method: string, path: string, body: unknown): Response => {
  const id = path.split("/")[3];
  const project = state.projects.find((candidate) => candidate.id === id);
  const others = state.projects.filter((candidate) => candidate !== project);

  const routes: Record<string, () => Response> = {
    "GET users": () => Response.json(state.username && { username: state.username }),
    "POST users": () => {
      state.username = (body as { username: string }).username;
      return respond(201, { username: state.username });
    },
    "POST session": () => {
      state.username = (body as { username: string }).username;
      return respond(200, { username: state.username });
    },
    "DELETE session": () => {
      state.username = null;
      return respond(204);
    },
    "POST projects": () => {
      if (path.endsWith("/ticket")) return project ? respond(200, { ticket: id }) : respond(404);
      const { name, pattern } = body as NewProject;
      const created = {
        ...createProjectOf(`new-${state.projects.length + 1}`, name),
        pattern: pattern as Project["pattern"],
      };
      state.projects = [created, ...state.projects];
      return respond(201, created);
    },
    "GET projects": () => {
      if (!id) return respond(200, state.projects);
      return project ? respond(200, project) : respond(404);
    },
    "PATCH projects": () => {
      if (!project) return respond(404);
      const changed = { ...project, ...(body as Pick<Project, "name">) };
      state.projects = [changed, ...others];
      state.rooms.sendToAll({ type: "renamed", name: changed.name });
      return respond(200, changed);
    },
    "PUT projects": () => {
      if (!project) return respond(404);
      if (path.endsWith("/invite")) project.inviteToken ??= `invite-${project.id}`;
      else project.shareToken ??= `token-${project.id}`;
      return respond(200, project);
    },
    "POST invites": () => {
      const invited = state.projects.find(({ inviteToken }) => inviteToken === id);
      return invited ? respond(200, { ticket: invited.id }) : respond(404);
    },
    "GET shared": () => {
      const shared = state.projects.find(({ shareToken }) => shareToken === id);
      return shared
        ? respond(200, { name: shared.name, pattern: shared.pattern, sounds: shared.sounds })
        : respond(404);
    },
    "DELETE projects": () => {
      if (path.endsWith("/share") || path.endsWith("/invite")) {
        if (project) project[path.endsWith("/share") ? "shareToken" : "inviteToken"] = null;
        return respond(204);
      }
      state.projects = others;
      return respond(204);
    },
  };
  const resource = path.split("/")[2];
  if (path.endsWith("/audio")) return new Response(path);
  if (resource === "projects" && !state.username) return respond(401);
  return routes[`${method} ${resource}`]?.() ?? respond(404);
};

/** Takes the place of `fetch`, and behaves like the API with its data in memory. */
export const startFakeApi = (initial: Partial<Omit<FakeApi, "rooms">> = {}): FakeApi => {
  const state: FakeApi = {
    username: null,
    projects: [],
    requests: [],
    failures: {},
    ...initial,
    rooms: startFakeRooms({
      load: (id) => state.projects.find((project) => project.id === id),
      save: (id, pattern) => {
        state.projects = state.projects.map((project) =>
          project.id === id ? { ...project, pattern: pattern as Project["pattern"] } : project,
        );
      },
    }),
  };

  vi.stubGlobal("fetch", async (request: Request) => {
    const path = new URL(request.url).pathname;
    const route = `${request.method} ${path}`;
    const text = await request.text();
    const body: unknown = text ? JSON.parse(text) : undefined;
    state.requests.push({ route, body });

    const failure = state.failures[route];
    if (failure === 0) throw new TypeError("Failed to fetch");
    return failure ? respond(failure) : answer(state, request.method, path, body);
  });

  return state;
};
