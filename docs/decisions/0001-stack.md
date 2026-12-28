# 1. Stack

**Status:** accepted

## Context

The app needs an interactive UI with precise audio, a REST API, persistence and, later, real-time
collaboration.

## Decision

- **FastAPI and PostgreSQL** for the backend. FastAPI supports WebSockets and produces an OpenAPI
  schema, which the frontend types are generated from.
- **React, TypeScript and Vite** for the frontend.
- **One repository** for both, so an API change and its frontend change land together.

## Alternatives

- **Node with Fastify:** would share a language with the frontend. Python was preferred, and generated
  types cover most of what sharing a language would give.
- **Next.js:** server rendering adds little to an app that runs almost entirely in the browser, and it
  would be a second server next to FastAPI.

## Consequences

- WebSocket messages are not part of OpenAPI and will need their own schemas.
