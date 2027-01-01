import { vi } from "vitest";
import type { NewProject, Project } from "@/features/projects/types";
import type { OwnSound } from "@/features/sounds/types";
import { createExamplePattern } from "@/pattern/example";
import { type FakeRooms, startFakeRooms } from "./fakeRooms";

interface FakeApi {
  /** Who is signed in. */
  username: string | null;
  projects: Project[];
  sounds: OwnSound[];
  /** What was asked, such as `PATCH /api/projects/1`, with its body, or its size if it is a file. */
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

const changeSound = (state: FakeApi, project: Project, trackId: string, soundId?: string) => {
  const { [trackId]: _, ...others } = project.sounds;
  const sound = state.sounds.find(({ id }) => id === soundId);
  if (soundId && !sound) return respond(404);
  project.sounds = sound ? { ...others, [trackId]: { id: sound.id, name: sound.name } } : others;
  state.rooms.sendToAll({ type: "sounds", sounds: project.sounds });
  return respond(200, project);
};

const answer = (
  state: FakeApi,
  method: string,
  { pathname: path, searchParams }: URL,
  body: unknown,
): Response => {
  const [, , resource, id, part, trackId] = path.split("/");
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
      if (part === "sounds" && trackId)
        return changeSound(state, project, trackId, (body as { soundId: string }).soundId);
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
      if (project && part === "sounds" && trackId) return changeSound(state, project, trackId);
      if (path.endsWith("/share") || path.endsWith("/invite")) {
        if (project) project[path.endsWith("/share") ? "shareToken" : "inviteToken"] = null;
        return respond(204);
      }
      state.projects = others;
      return respond(204);
    },
    "GET sounds": () => respond(200, state.sounds),
    "POST sounds": () => {
      const name = searchParams.get("name") ?? "";
      const added = { id: `sound-${state.sounds.length + 1}`, name };
      state.sounds = [...state.sounds, { ...added, projectCount: 0 }];
      return respond(201, added);
    },
    "DELETE sounds": () => {
      state.sounds = state.sounds.filter((sound) => sound.id !== id);
      state.projects.forEach((candidate) => {
        candidate.sounds = Object.fromEntries(
          Object.entries(candidate.sounds).filter(([, sound]) => sound.id !== id),
        );
        state.rooms.sendToAll({ type: "sounds", sounds: candidate.sounds });
      });
      return respond(204);
    },
  };
  if (path.endsWith("/audio")) return new Response(path);
  if (resource === "projects" && !state.username) return respond(401);
  return routes[`${method} ${resource}`]?.() ?? respond(404);
};

/** Takes the place of `fetch`, and behaves like the API with its data in memory. */
export const startFakeApi = (initial: Partial<Omit<FakeApi, "rooms">> = {}): FakeApi => {
  const state: FakeApi = {
    username: null,
    projects: [],
    sounds: [],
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
    const url = new URL(request.url);
    const route = `${request.method} ${url.pathname}`;
    const content = await request.arrayBuffer();
    const isFile = request.headers.get("Content-Type") === "audio/wav";
    const text = isFile ? String(content.byteLength) : new TextDecoder().decode(content);
    const body: unknown = text ? JSON.parse(text) : undefined;
    state.requests.push({ route, body });

    const failure = state.failures[route];
    if (failure === 0) throw new TypeError("Failed to fetch");
    return failure ? respond(failure) : answer(state, request.method, url, body);
  });

  return state;
};
