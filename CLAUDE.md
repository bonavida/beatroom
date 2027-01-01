# Beatroom

Collaborative step sequencer. Scope and phases: `docs/roadmap.md`. Work only on the current phase.

## Layout

Both sides are organized by domain (see `docs/decisions/0004-code-structure.md`).

- `backend/`: FastAPI. Conventions in `backend/CLAUDE.md`.
- `frontend/`: React + Vite. Conventions in `frontend/CLAUDE.md`.
- `tools/api-types/`: isolated generator for the frontend API types (see `docs/decisions/0002-isolated-api-type-generator.md`).
- `.claude/`: permissions, a hook that formats and lints each edited file, and skills for repeated tasks.

## Commands

- `make check`: every check. Needs the database: `docker compose up -d db`.
- `make format`: format the code.
- `make api-types`: run after any change to API routes or schemas, and commit the result.

## Working on a task

- Recommend one approach and explain its trade-offs, instead of listing options neutrally.
- Ask before adding a dependency, doing a large refactor or changing the project structure.
- Choose the simplest solution that works, without premature abstraction or optimization.
- Explain non-obvious patterns or type inference when introducing them.
- Before downgrading a dependency for the whole project, check whether the conflict can be isolated.
- Before finishing, run `make check` and fix what fails.

## Conventions

- Everything in the repository is in English: code, comments, docs and commits.
- Extract magic numbers and strings into named constants, in the module that owns them. No global `types`, `constants` or `utils` files.
- Prefer early returns to `else`, and keep nesting shallow.
- Comment only when the intent is not obvious from the code.
- Never edit `backend/openapi.json` or `frontend/src/api/schema.d.ts` by hand.
- Test at the lowest level that proves the behavior. End-to-end tests are only for the critical flows listed in `docs/roadmap.md`.
- Make small commits, each with one purpose and passing checks.
- When a phase changes what users see, update the README: demo link, GIF and technical decisions.
- Record significant technical choices in `docs/decisions/`.
