# Roadmap

A collaborative step sequencer: several people make a beat together in real time.

## Summary

| Phase                  | Outcome                                 | Release  |
| ---------------------- | --------------------------------------- | -------- |
| 0. Foundation          | A project that runs, with quality gates | None     |
| 1. Sequencer           | Create and play a beat in the browser   | `v0.1.0` |
| 2. Accounts and saving | Save projects and share them            | `v0.2.0` |
| 3. Collaboration       | Edit a beat with other people           | `v0.3.0` |
| 4. Polish              | A complete, presentable version         | `v1.0.0` |

A phase is done when:

- It meets its exit criteria, and CI is green.
- From phase 1, the live demo is up to date, and the README opens with its link and a current GIF.
- The technical decisions section of the README covers what was chosen, why and what was rejected.

Something small and finished beats something ambitious and half done: if a phase grows, cut scope.

## Phase 0: Foundation

**Scope**

- `backend/` and `frontend/`, with Docker Compose for the app and PostgreSQL.
- A FastAPI health endpoint and a React page that reads it.
- Lint, formatting, types and tests on both sides, run in GitHub Actions.
- TypeScript types generated from OpenAPI.
- Initial README, license, a basic `CLAUDE.md` and `docs/ai-workflow.md`.

**Exit criteria**

- One command starts everything from a clean clone.
- A lint, type or test error fails CI.

## Phase 1: Single-user sequencer

Details in the [phase 1 spec](specs/phase-1-sequencer.md).

**Scope**

- A 16-step grid with 4 to 6 sounds.
- Play, stop, tempo, and volume and mute per track.
- An audio engine separate from React, scheduling ahead on the Web Audio clock.
- A poster drawn from the beat, and three themes: Light, Dark and Yellow.
- A draft saved in the browser.
- Keyboard support and a layout that works on phones.
- A public demo on Vercel, frontend only, with its link and a GIF at the top of the README.
- Playwright set up and running in CI.

**Exit criteria**

- Timing stays steady while editing the grid and changing the tempo.
- Tests for the scheduling logic, and one end-to-end test that creates a pattern and plays it.

**Out of scope:** accounts, recording, uploading sounds.

## Phase 2: Accounts and saving

**Scope**

- Sign up, sign in and sign out, with `HttpOnly` cookies and hashed passwords.
- Create, list, rename, duplicate and delete projects.
- A public read-only link.
- Turn the local draft into a project on sign-up.
- Deployment of the backend and database.

**Initial model:** `users`, `sessions`, `projects` (pattern stored as JSONB with a schema version),
`share_links`. Migrations use Alembic.

**Exit criteria**

- One end-to-end test: sign up, save a project and open it again.
- Permission tests: nobody can read or change someone else's project without a link.
- Migrations apply from scratch in CI.

**Out of scope:** Google or GitHub sign-in, password recovery by email.

## Phase 3: Real-time collaboration

**Scope**

- WebSocket rooms, with an invitation link that allows editing.
- The server validates and orders changes; the last write to each cell wins.
- Who is present, and their cursors.
- Reconnection that recovers the current state.
- Periodic saving of the room state.
- The pattern is synchronized, not the exact playback moment.

**Exit criteria**

- Two browsers editing at once end up with the same pattern, proven by an end-to-end test.
- Losing and recovering the connection loses no change the server had confirmed.

**Accepted limit:** a single server instance. Scaling out (for example, with Redis) is documented, not
built.

## Phase 4: Polish and v1.0

**Scope**

- WAV export, and download of the poster as an image.
- Editing on the poster itself, and painting several steps by dragging, with mouse and touch.
- A review of accessibility, performance, errors and empty states.
- Rate limiting on sensitive routes, and structured logs.
- Final README review: demo, GIF, architecture diagram and technical decisions.
- A sample project to try the app without signing up.

**Exit criteria**

- Someone new to the project understands it and tries it in under a minute.

## Releases

- One GitHub release per phase from phase 1, tagged with semantic versioning.
- Short notes: what is new, a screenshot or GIF, and known limitations.
- Patch releases between phases only when a fix is worth it.
- No package publishing or version automation: this is a deployed app.

## Testing

| Level       | What it covers                                                         | Tools                               |
| ----------- | ---------------------------------------------------------------------- | ----------------------------------- |
| Unit        | Logic without I/O: scheduling, pattern changes, validation             | Vitest, pytest                      |
| Integration | API routes with a real PostgreSQL; components with a fake API response | pytest, Vitest with Testing Library |
| End-to-end  | Critical flows only, in a real browser                                 | Playwright                          |

End-to-end tests are slow and costly to maintain, so there is one per critical flow: play a beat
(phase 1), save and reopen a project (phase 2), and edit together (phase 3). Anything else is tested
at a lower level.

## Way of working

- A short spec in `docs/specs/` at the start of each phase from phase 1.
- Small commits, each with one purpose and a clear message.
- Short branches and pull requests into `main`, always with green CI.
- Significant choices recorded in `docs/decisions/`.

## Open decisions

- Confirm Northflank for the backend, and choose where PostgreSQL runs, at the start of phase 2. See
  [decision 3](decisions/0003-hosting.md).

## After v1.0

- Generate patterns with AI from a description, such as "slow funk with a syncopated kick".
- Version history, and remixing public projects.
- More of the Claude Code setup:
  - [x] Specific `CLAUDE.md` files in `backend/` and `frontend/`.
  - [ ] `.claude/settings.json` with narrow permissions, and hooks that run Ruff or Oxlint after edits.
  - [ ] `.claude/skills/` for repeated tasks, such as adding an endpoint with its tests.

When documenting AI use: record only real cases, understand everything that is committed, and never
commit full conversations, secrets or `.claude/settings.local.json`.
