# 8. How changes are combined

**Status:** accepted

## Context

Several people change the same beat at once, on connections that are slow or get lost. Their screens have to
end up the same. The pattern is small and has a fixed shape: 6 tracks and 2 melodies of 16 steps, and a few
controls.

## Decision

- **The server orders the changes.** Each room lives in one process, which applies them one by one and sends
  them to everyone in that order.
- **A change sets a value**, and the last one for each cell or control wins.
- **The browser does not wait.** It shows its own changes at once, on top of the last version of the server.
- **It keeps each change until it is in the database**, and sends it again after a lost connection or a
  restart of the server.

## Alternatives

- **CRDTs, with Yjs:** made for combining changes without a server that orders them, and for text where
  positions move. Here there is always a server and the cells do not move, so it would add a dependency and
  a second format for the pattern to solve a problem that this app does not have.
- **Operational transformation:** also for positions that move.
- **Sending the whole pattern with each change:** much simpler, but two people working on different tracks
  would erase what the other did.
- **Server-sent events and normal requests:** they would go through Vercel, but every pointer movement would
  be a request, and their order would have to be rebuilt.

## Consequences

- The rules fit in a few pure functions, which can be tested with random changes.
- They are written twice, in Python and TypeScript, and one file of examples checks both.
- Working for a long time without a connection is possible, but on coming back those changes win over what
  others did meanwhile in the same cells.
- A second instance of the server would need something like Redis.
