# 4. Code structure and API access

**Status:** accepted

## Context

The app will grow from one endpoint and one page to accounts, projects and live rooms. Both sides need
a predictable place for each piece of code before that happens.

## Decision

- **Both sides are organized by domain.** The backend has one package per domain (`health`, then `auth`,
  `projects` and `rooms`), each with its router, schemas, models and service as needed. The frontend has
  one folder per feature in `src/features`.
- **Inside a frontend feature, code is sorted by kind:** `components`, `hooks`, `utils`, `types.ts` and
  `constants.ts`. Props stay next to their component, because nothing else uses them.
- **Frontend features never import each other.** What several need, such as the store of the beat, goes in a
  shared folder. Oxlint enforces it.
- **Pages put features together**, in `src/pages`. A page can use any feature, and no feature knows the pages.
- **Pattern and audio stay outside the features**, in `src/pattern` and `src/audio`. Several features use
  them, and they do not depend on React. Oxlint enforces it.
- **Backend services are functions that use SQLAlchemy directly.** Routers only deal with HTTP. Services
  raise domain errors, which are turned into responses in one place.
- **Components reach the API through hooks** built with TanStack Query, in the `api.ts` file of each
  feature. The hooks use the client typed from the OpenAPI schema.
- **TanStack Router** handles the pages, with all the routes in `src/router.ts`. Its option of taking routes
  from the names of the files needs a generator, which is not worth it for a few pages.

| State                        | Lives in       |
| ---------------------------- | -------------- |
| Server data                  | TanStack Query |
| Pattern and playback         | Zustand        |
| Current page and open room   | The URL        |
| Anything used by a component | `useState`     |

Zustand is used for the pattern because the audio engine reads it from outside React.

## Alternatives

- **Backend by layer** (`api`, `models`, `schemas`): common in small FastAPI projects, but a change to one
  domain is spread over several folders.
- **A flat folder per feature:** what the sequencer had until `v0.2.0`. With 22 modules together, it was hard
  to tell components, state and helpers apart, and the poster depended on the sequencer to read the beat.
- **A folder per component**, with its own types and constants: many folders with one or two files.
- **Repositories on the backend:** an extra layer that would mostly repeat SQLAlchemy.
- **Service classes on the frontend:** they would repeat what the typed client and the hooks already do.
- **React Router:** better known, but its route parameters and links are not type-checked as thoroughly.

## Consequences

- Folders appear when a phase needs them, not before.
- `constants.ts` can become a drawer for everything. When one grows too much, it is split by topic.
