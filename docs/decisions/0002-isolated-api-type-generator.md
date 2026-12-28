# 2. Isolated API type generator

**Status:** accepted

## Context

`openapi-typescript` 7.13 generates the frontend API types from the OpenAPI schema. It declares a peer
dependency on TypeScript 5, so npm refuses to install it next to TypeScript 7, which the frontend uses.

## Decision

Keep the generator in its own package, `tools/api-types`, with TypeScript 5.9. The frontend stays on
TypeScript 7. The two only share the generated file, `frontend/src/api/schema.d.ts`.

The schema and the types are committed, and CI fails if they are out of date.

## Alternatives

- **TypeScript 5.9 everywhere:** simpler to install, but one tool would hold back the whole frontend.
- **`--legacy-peer-deps`:** hides this conflict and any future one.

## Consequences

- There is one more package to install and update.
- Once `openapi-typescript` supports TypeScript 7, it can move into the frontend and this package can go.
