# Beatroom

A step sequencer for making beats together, in real time, in the browser.

**[Try the live demo](https://beatroom-teal.vercel.app)**

![Making a beat, where each sound adds a shape to its poster, then recording a door to use it as the snare, and sharing a link. Someone joins from a phone, and both change the beat at once while it plays: one paints a whole row of hats with a drag. At the end, the poster is ready to download](docs/images/beatroom.gif)

Every beat is also a poster: each sound prints a shape, where and when it plays.

- **Make a beat at once.** Drums, bass and a lead, with three kits, and no account needed.
- **Make it together.** Up to 8 people change the same beat from a link, also without an account.
- **Use your own sounds.** Record a door, and it is your snare.
- **Take it with you.** Download the poster as an image and the beat as a sound.

It works with a keyboard and on small screens, and has three themes.

## Stack

- **Backend:** Python, FastAPI, WebSockets, SQLAlchemy, Alembic, PostgreSQL
- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Zustand, TanStack Router and Query, Web Audio
- **Tooling:** uv, Ruff, mypy, pytest, Oxlint, Prettier, Vitest, Playwright, Docker Compose, GitHub Actions
- **Hosting:** Vercel, Northflank, Neon

## How it works

```mermaid
flowchart LR
    subgraph browser [Browser]
        ui["React<br/>grid and poster"] <--> store["Zustand<br/>the beat"]
        store --> audio["Web Audio<br/>scheduler and instruments"]
    end
    subgraph api [API, one process]
        http["Routes<br/>accounts, beats, sounds"]
        room["Rooms<br/>order every change"]
    end
    db[("PostgreSQL")]

    ui -- HTTPS --> vercel["Vercel<br/>page, forwards /api"] --> http
    store <-- WebSocket --> room
    http --> db
    room -- "a second later" --> db
```

- **Playing:** the engine does not know about React. It reads the beat from the store and schedules each step a moment
  ahead, on the clock of the audio, so that a busy page does not break the rhythm.
- **Changing it together:** each change shows at once, and goes to the room of the beat. The room puts the changes in
  order and sends them to everyone, and the browser keeps its own until they are in the database.

## Run it

You need Docker with Compose.

```bash
docker compose up --build
```

- App: <http://localhost:5173>
- API docs: <http://localhost:8000/docs>

## Develop

To run the checks on your machine you also need [uv](https://docs.astral.sh/uv/), Node.js
(22.22.2 or later, or 24.15 or later), [pnpm](https://pnpm.io/) and Make.

| Command          | What it does                                                          |
| ---------------- | --------------------------------------------------------------------- |
| `make dev`       | Starts the database, API and frontend, reloading on source changes    |
| `make install`   | Installs dependencies on your machine                                 |
| `make check`     | Runs formatting, lint, types, tests and build (needs the database)    |
| `make e2e`       | Tries the main flows in real browsers (needs the database)            |
| `make format`    | Formats the code                                                      |
| `make api-types` | Regenerates the OpenAPI schema and frontend types after an API change |

To start only the database: `docker compose up -d db`. To download the browsers for `make e2e`, once:
`cd frontend && pnpm exec playwright install`.

## Technical decisions

| Choice                                | Why                                                                   | Rejected                                     |
| ------------------------------------- | --------------------------------------------------------------------- | -------------------------------------------- |
| FastAPI                               | WebSocket support, and an OpenAPI schema for typed clients            | Node with Fastify                            |
| React with Vite                       | The app runs almost entirely in the browser                           | Next.js: a second server with little benefit |
| Types generated from OpenAPI          | CI catches API changes that the frontend has not picked up            | Types written by hand                        |
| Type generator in a separate package  | It needs TypeScript 5, while the frontend stays on version 7          | TypeScript 5 everywhere                      |
| Steps scheduled on the audio clock    | The beat stays steady while the page is busy                          | `setInterval`, Tone.js                       |
| Notes stored as rows of a scale       | Changing the scale keeps the melody, and wrong notes are impossible   | MIDI pitches                                 |
| Sessions stored in the database       | Signing out ends them at once, on the server too                      | JWT                                          |
| The server orders every change        | Everyone ends up with the same beat, with rules that fit on a page    | CRDTs with Yjs                               |
| Changes are kept until they are saved | With the page open, a lost connection or a restart loses nothing      | Sending each change once                     |
| WebSocket straight to the API         | Vercel does not forward it. A ticket for one use replaces the cookie  | Polling, a second host for the frontend      |
| The browser converts every sound      | It can already read them, and the server only has to check one format | FFmpeg on the server                         |
| Sounds stored in the database         | They are small and few, and follow the access of their beats          | Object storage: another service to run       |
| The sound file uses the same engine   | It sounds like the app, without a second version of each instrument   | Recording it while it plays, FFmpeg          |
| Limits by address trust a secret      | Anyone can claim any address, except through our own proxy            | Believing `X-Forwarded-For`                  |
| Code organized by domain              | A change to one domain stays in one folder, on both sides             | Folders by technical layer                   |

The full reasoning is in [docs/decisions](docs/decisions/).

## Documentation

- [How AI is used in this project](docs/ai-workflow.md), with what went wrong too
- [Roadmap](docs/roadmap.md), with a [spec](docs/specs/) for each phase
- [Deployment](docs/deployment.md)

## License

[MIT](LICENSE)
