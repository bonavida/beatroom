# Beatroom

A step sequencer for making beats together, in real time, in the browser.

**[Try the live demo](https://beatroom-teal.vercel.app)**

![Making a beat with drums, bass and a lead: each sound adds a shape to the poster, which lights up as it plays, in three color themes](docs/images/beatroom.gif)

> **Status:** early development. You can already make a beat with drums, bass and a lead, and it is
> still there when you come back. Sharing it and playing with others come later. See the [roadmap](docs/roadmap.md).

## Stack

- **Backend:** Python, FastAPI, SQLAlchemy, Alembic, PostgreSQL
- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Zustand, Web Audio
- **Tooling:** uv, Ruff, mypy, pytest, Oxlint, Prettier, Vitest, Playwright, Docker Compose, GitHub Actions, Vercel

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
| `make e2e`       | Plays a beat in a real browser                                        |
| `make format`    | Formats the code                                                      |
| `make api-types` | Regenerates the OpenAPI schema and frontend types after an API change |

To start only the database: `docker compose up -d db`. To download the browser for `make e2e`, once:
`cd frontend && pnpm exec playwright install chromium`.

## Technical decisions

| Choice                               | Why                                                                 | Rejected                                     |
| ------------------------------------ | ------------------------------------------------------------------- | -------------------------------------------- |
| FastAPI                              | WebSocket support, and an OpenAPI schema for typed clients          | Node with Fastify                            |
| React with Vite                      | The app runs almost entirely in the browser                         | Next.js: a second server with little benefit |
| Types generated from OpenAPI         | CI catches API changes that the frontend has not picked up          | Types written by hand                        |
| Type generator in a separate package | It needs TypeScript 5, while the frontend stays on version 7        | TypeScript 5 everywhere                      |
| Steps scheduled on the audio clock   | The beat stays steady while the page is busy                        | `setInterval`, Tone.js                       |
| Notes stored as rows of a scale      | Changing the scale keeps the melody, and wrong notes are impossible | MIDI pitches                                 |
| Code organized by domain             | A change to one domain stays in one folder, on both sides           | Folders by technical layer                   |

The full reasoning is in [docs/decisions](docs/decisions/).

## Documentation

- [Roadmap](docs/roadmap.md)
- [How AI is used in this project](docs/ai-workflow.md)

## License

[MIT](LICENSE)
