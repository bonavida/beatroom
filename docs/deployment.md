# Deployment

Every change to `main` is published. [Decision 3](decisions/0003-hosting.md) explains why these hosts.

```text
Browser → Vercel (frontend, forwards /api) → Northflank (API) → Neon (PostgreSQL)
Browser ──────────── WebSocket ────────────→ Northflank
```

## Vercel

Builds the `frontend` folder. `frontend/vercel.json` holds the address of the API three times: to forward
the requests, and in the build command and the security policy, because Vercel does not forward WebSockets and the
browser has to connect to the API directly. Every other address goes to the app, which decides what page it is.

It also adds the header `X-Proxy-Secret` to what it forwards, with the value of the variable
`BEATROOM_PROXY_SECRET` of the project. Visitors cannot write this header, because Vercel replaces theirs.

Every answer has a content security policy, which only allows what the app uses: its own files, its API, and the
images that it makes. Something new from another site has to be added there. The end-to-end tests use the same policy.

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
| Runtime variable | `BEATROOM_PROXY_SECRET`, the same as in Vercel |
| Health check | Readiness, TCP, port `8000` |

The container applies the pending migrations and then starts the API, which takes about 20 seconds on the
smallest plan. The readiness check keeps the previous version answering until then. It must not use
`/api/health`, which queries the database and would never let it sleep.

The logs have one line of JSON for each request, with its route, status and duration, and one for each error. They
never have the address that was asked for, which can be a private link, or who asked for it.

## The shared secret

New accounts and sign-ins are limited for each internet address. Vercel says which one each visitor has, and the
secret is how the API knows that it is Vercel who says it. Any random text of 32 characters or more works, for
example from `openssl rand -hex 32`.

Without it in Northflank, the API does not limit by address. So **it goes first in Vercel, followed by a new
deployment, and then in Northflank**. The other way around, all the visitors would share the limit of the address of
Vercel. To change it, remove it from Northflank first.

## Neon

One PostgreSQL 17 database in Frankfurt. Use the direct address, without `-pooler` in its host: the pooler can
break the prepared statements of asyncpg.
