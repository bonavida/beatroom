# 3. Hosting

**Status:** accepted for the frontend and the database; provisional for the API, to confirm with its first
deployment

## Context

The live demo should cost nothing and respond quickly to someone opening it for the first time. From
phase 4, the backend holds long-lived WebSocket connections and keeps each room in one process.

## Decision

- **Vercel** for the frontend, from phase 1. It builds only the `frontend` folder, and publishes every
  change to `main`.
- **Northflank** for the API, from phase 3. Its free plan keeps services running, and its public ports
  support WebSockets.
- **Neon** for PostgreSQL, from phase 3. Its limits are documented, and reaching them stops the database
  instead of charging for it.
- **Vercel forwards `/api` to Northflank**, so the browser sees a single origin and the session cookie needs
  no CORS setup.
- The sequencer works without the backend, so the demo still plays if the API is down.

## Alternatives

- **PostgreSQL on Northflank:** one provider less, and always awake. But projects would be lost if the API
  has to move, and the API is the part most likely to move.
- **Render:** free services sleep after 15 minutes without traffic and take about a minute to wake.
- **Koyeb:** the free service sleeps after an hour without traffic. This is the fallback.
- **Google Cloud Run:** an open room uses up the free allowance, and usage beyond it is billed.
- **Everything on Vercel:** functions stop after 300 seconds on the free plan, and a room could be split
  across instances, which would require something like Redis.

## Consequences

- Neon sleeps after 5 minutes without queries, so the first request after a quiet period is a little slower.
  The free plan includes 100 compute hours a month: the health check that Northflank repeats must not query
  the database, or it would never sleep.
- Northflank asks for a payment method, and its free plan is not meant for production. It promises no
  unexpected charges, but does not say what happens over the free limits. A billing alert and a single small
  service keep the usage low.
- **To confirm with the first deployment:** that cookies pass through Vercel in both directions, and how long
  Northflank keeps a WebSocket open, which its documentation does not say.
- Vercel does not document WebSockets through this kind of forwarding. In phase 4 the browser may have to
  connect to Northflank directly, where the session cookie is not sent.
- The backend stays a standard container with a standard PostgreSQL, so it can move to another host.
