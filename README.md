# Beatroom

A step sequencer for making beats together, in real time, in the browser.

**[Try the live demo](https://beatroom-teal.vercel.app)**

![Making a beat, where each sound adds a shape to its poster, then naming it, saving it to a wall of posters, and opening its shared link in three color themes](docs/images/beatroom.gif)

> **Status:** early development. You can make a beat with drums, bass and a lead without an account, and
> create one to keep your beats and share them with a link. Playing together in real time comes next. See
> the [roadmap](docs/roadmap.md).

## Stack

- **Backend:** Python, FastAPI, SQLAlchemy, Alembic, PostgreSQL
- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Zustand, TanStack Router and Query, Web Audio
- **Tooling:** uv, Ruff, mypy, pytest, Oxlint, Prettier, Vitest, Playwright, Docker Compose, GitHub Actions
- **Hosting:** Vercel, Northflank, Neon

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
| `make e2e`       | Plays and saves a beat in a real browser (needs the database)         |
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
| Sessions stored in the database      | Signing out ends them at once, on the server too                    | JWT                                          |
| One save request at a time           | An old version of a beat never arrives after a new one              | A request for each change                    |
| Code organized by domain             | A change to one domain stays in one folder, on both sides           | Folders by technical layer                   |

The full reasoning is in [docs/decisions](docs/decisions/).

## Documentation

- [Roadmap](docs/roadmap.md)
- [How AI is used in this project](docs/ai-workflow.md)

## License

[MIT](LICENSE)
