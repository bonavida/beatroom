# 3. Hosting

**Status:** accepted for the frontend; provisional for the backend, to confirm at the start of phase 2

## Context

The live demo should cost nothing and respond quickly to someone opening it for the first time. From
phase 3, the backend holds long-lived WebSocket connections and keeps each room in one process.

## Decision

- **Vercel** for the frontend, from phase 1.
- **Northflank** for the API, from phase 2. Its free plan keeps services running, and its public ports
  support WebSockets.
- **PostgreSQL** on Northflank or Neon, to be chosen in phase 2.
- The sequencer works without the backend, so the demo still plays if the API is down.

## Alternatives

- **Render:** free services sleep after 15 minutes without traffic and take about a minute to wake.
- **Koyeb:** the free service sleeps after an hour without traffic. This is the fallback.
- **Google Cloud Run:** an open room uses up the free allowance, and usage beyond it is billed.
- **Everything on Vercel:** functions stop after 300 seconds on the free plan, and a room could be split
  across instances, which would require something like Redis.

## Consequences

- Northflank asks for a payment method, and its free plan is not meant for production.
- To confirm before phase 2: whether usage over the free limits is charged or blocked, and whether
  WebSocket connections have a maximum duration.
- The backend stays a standard container with a standard PostgreSQL, so it can move to another host.
