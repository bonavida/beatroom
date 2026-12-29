# 3. Hosting

**Status:** accepted, and confirmed with the first deployment of the API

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
- The free plan of Northflank has one region in Europe, in the United Kingdom, and the database is in
  Frankfurt. A request with one small query takes about 60 ms in the server.
- Cookies pass through Vercel in both directions.
- A WebSocket with a message every 20 seconds stayed open for the 25 minutes of the test. A silent one was cut
  after 21 minutes without notice, and each deployment closes them all. In phase 4 the browser must send a
  regular signal and reconnect by itself.
- Vercel does not forward WebSockets to another host: the API receives a normal request. In phase 4 the
  browser connects to Northflank directly, where the session cookie is not sent.
- The backend stays a standard container with a standard PostgreSQL, so it can move to another host.
