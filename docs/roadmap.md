# Roadmap

A collaborative step sequencer: several people make a beat together in real time.

## Summary

| Phase                  | Outcome                                 | Release  |
| ---------------------- | --------------------------------------- | -------- |
| 0. Foundation          | A project that runs, with quality gates | None     |
| 1. Sequencer           | Create and play a beat in the browser   | `v0.1.0` |
| 2. Melody              | Add bass, a lead and swing              | `v0.2.0` |
| 3. Accounts and saving | Save projects and share them            | `v0.3.0` |
| 4. Collaboration       | Edit a beat with other people           | `v0.4.0` |
| 5. Your own sounds     | Use short sounds of your own            | `v0.5.0` |
| 6. Polish              | A complete, presentable version         | `v1.0.0` |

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

- A 16-step grid with 6 drum tracks, and three kits that change how they sound.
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

**Out of scope:** melody, accounts, recording, uploading sounds.

## Phase 2: Melody

Kept small on purpose: it comes before accounts because it changes the shape of the pattern, which is easier
while no projects are stored in a database.

**Scope**

- A bass track and a lead track, with one note per step.
- The kit also sets the tone of bass and lead. The tape wobble of the lo-fi kit stays within 5 cents, so
  the lead never sounds out of tune.
- Notes limited to one of three scales, so that a beat sounds right without knowing music theory.
- Drums, bass and lead are edited one section at a time, so that steps stay large enough on a phone.
- Swing, which delays every second step to loosen the rhythm. The grid shows it: the width of a step is how
  long it lasts.
- The poster also draws the melody, with each note at its pitch.
- Drafts from phase 1 are upgraded to the new pattern version.

**Exit criteria**

- A draft made in `v0.1.0` opens with its beat unchanged.
- Drums, bass and lead can all be edited on a phone.

**Out of scope:** chords, note lengths, free choice of notes outside the scale, MIDI.

Details in the [phase 2 spec](specs/phase-2-melody.md).

## Phase 3: Accounts and saving

**Scope**

- Sign up, sign in and sign out, with `HttpOnly` cookies and hashed passwords.
- Create, list, rename, duplicate and delete projects.
- A public read-only link.
- Turn the local draft into a project when saving it.
- A limit on failed sign-ins.
- Deployment of the backend and database.

**Initial model:** `users`, `sessions` and `projects` (pattern stored as JSONB with a schema version).
Migrations use Alembic.

**Exit criteria**

- One end-to-end test: sign up, save a project and open it again.
- Permission tests: nobody can read or change someone else's project without a link.
- Migrations apply from scratch in CI.

**Out of scope:** Google or GitHub sign-in, password recovery by email.

Details in the [phase 3 spec](specs/phase-3-accounts.md).

## Phase 4: Real-time collaboration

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

## Phase 5: Your own sounds

**Scope**

- Upload or record a short sound, up to about 2 seconds, and use it on a drum track.
- The server checks the real type, size and length of each file, and limits storage per account.
- A sound is private to its owner, and can be heard by whoever can open a project that uses it.
- Deleting a sound that a project uses leaves that track with the sound of its kit.

**Exit criteria**

- Integration tests: files that are too long, too large or not audio are rejected.
- Permission tests: a sound cannot be read without access to it or to a project that uses it.

**Out of scope:** full songs and recorded melodies. They would have to be stretched to each tempo, bring
copyright problems to a public demo, and cannot be edited note by note with other people.

If time runs short, this phase is cut before collaboration.

## Phase 6: Polish and v1.0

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
(phase 1), save and reopen a project (phase 3), and edit together (phase 4). Anything else is tested
at a lower level.

## Way of working

- A short spec in `docs/specs/` at the start of each phase from phase 1.
- Small commits, each with one purpose and a clear message.
- Short branches and pull requests into `main`, always with green CI.
- Significant choices recorded in `docs/decisions/`.

## Open decisions

- Confirm Northflank for the backend with the first deployment of phase 3. See
  [decision 3](decisions/0003-hosting.md).
- Choose how the browser opens WebSocket connections at the start of phase 4.
- Choose where sound files are stored at the start of phase 5.

## After v1.0

- Generate patterns with AI from a description, such as "slow funk with a syncopated kick".
- Version history, and remixing public projects.
- More of the Claude Code setup:
  - [x] Specific `CLAUDE.md` files in `backend/` and `frontend/`.
  - [ ] `.claude/settings.json` with narrow permissions, and hooks that run Ruff or Oxlint after edits.
  - [ ] `.claude/skills/` for repeated tasks, such as adding an endpoint with its tests.

When documenting AI use: record only real cases, understand everything that is committed, and never
commit full conversations, secrets or `.claude/settings.local.json`.
