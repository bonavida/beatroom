# Beatroom

Collaborative step sequencer. Scope and phases: `docs/roadmap.md`. Work only on the current phase.

## Layout

- `backend/`: FastAPI. `app/api` has routes, `app/schemas` Pydantic models, `app/core` configuration and database.
- `frontend/`: React + Vite. Code is grouped by feature in `src/features`; `src/api` is the API client.
- `tools/api-types/`: isolated generator for the frontend API types (see `docs/decisions/0002`).

## Commands

- `make check`: every check. Needs the database: `docker compose up -d db`.
- `make format`: format the code.
- `make api-types`: run after any change to API routes or schemas, and commit the result.

## Conventions

- Everything in the repository is in English: code, comments, docs and commits.
- Never edit `backend/openapi.json` or `frontend/src/api/schema.d.ts` by hand.
- Frontend API calls go through `src/api/client.ts`, with types from the generated schema.
- Backend integration tests use a real PostgreSQL database, not a mock.
- Test at the lowest level that proves the behavior. End-to-end tests are only for the critical flows listed in `docs/roadmap.md`.
- Make small commits, each with one purpose and passing checks.
- When a phase changes what users see, update the README: demo link, GIF and technical decisions.
- Keep layers minimal: add a service or repository module when there is logic to put in it.
- Before downgrading a dependency for the whole project, check whether the conflict can be isolated.
- Record significant technical choices in `docs/decisions/`.
