# 7. Sessions in the database

**Status:** accepted

## Context

From phase 3, people have accounts. The API has to know who makes each request, on a free service with one
small instance, and phase 4 will also need it when a WebSocket opens.

## Decision

- **A session is a random token in an `HttpOnly` cookie**, and a row in the database with its hash.
- **The browser only talks to the address of the app**, which forwards `/api` to the API. The cookie is
  `SameSite=Lax`, and the API sends no CORS headers.
- **Accounts have a username and a password**, hashed with Argon2id. There is no email.

## Alternatives

- **Signed tokens (JWT):** no query for each request, but a session could not be ended before it expires
  without keeping a list of them, which is the table that they were meant to avoid.
- **A token in `localStorage`:** simpler to send, but any script on the page could read it.
- **Signing in with Google or GitHub:** no passwords to keep, but trying the demo would mean giving it access
  to another account.
- **An authentication service:** less code, but one more service to depend on, and it would hide the part of
  the backend that this project wants to show.

## Consequences

- Signing out works at once, on the server too, and a copy of the database has no usable tokens.
- Each request that needs an account makes one more query, by primary key.
- A forgotten password cannot be recovered. The sign-up form says so.
- The limit on failed sign-ins is in memory, which is enough while there is one instance.
