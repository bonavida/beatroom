# Deployment

Every change to `main` is published. [Decision 3](decisions/0003-hosting.md) explains why these hosts.

```text
Browser → Vercel (frontend, forwards /api) → Northflank (API) → Neon (PostgreSQL)
Browser ──────────── WebSocket ────────────→ Northflank
```

## Vercel

Builds the `frontend` folder. `frontend/vercel.json` holds the address of the API twice: to forward the
requests, and in the build command, because Vercel does not forward WebSockets and the browser has to connect to
the API directly. Every other address goes to the app, which decides what page it is.

## Northflank

One combined service, which builds and runs the last stage of `backend/Dockerfile`:

| Setting | Value |
|---|---|
| Region | Europe - West |
| Branch | `main` |
| Build context | `/backend` |
| Dockerfile | `/backend/Dockerfile` |
| Port | `8000`, HTTP, public |
| Instances | 1 |
| Runtime variable | `BEATROOM_DATABASE_URL`, the direct address from Neon |
| Health check | Readiness, TCP, port `8000` |

The container applies the pending migrations and then starts the API, which takes about 20 seconds on the
smallest plan. The readiness check keeps the previous version answering until then. It must not use
`/api/health`, which queries the database and would never let it sleep.

## Neon

One PostgreSQL 17 database in Frankfurt. Use the direct address, without `-pooler` in its host: the pooler can
break the prepared statements of asyncpg.
