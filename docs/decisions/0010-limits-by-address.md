# 10. Whose address to believe

**Status:** accepted

## Context

New accounts and sign-ins are limited for each internet address. Requests reach the API through Vercel, and its own
address on Northflank is public too, because the WebSocket needs it. A header says where a request comes from, but
someone who writes straight to the API can put anything in it.

## Decision

**Vercel adds a secret to what it forwards**, and it replaces any value that a visitor sends.

- With the right secret, the API believes the address that Vercel gives.
- Without it, the API uses the one that Northflank writes, which is the address of whoever connects.
- If the API has no secret of its own, it does not limit by address. This is how development works.

The attempts are counted in memory, like the ones of each username.

## Alternatives

- **Believing `X-Forwarded-For`:** a script with a different false address each time would never reach the limit.
- **Trusting the addresses that Vercel connects from:** its other projects share them, so they prove little.
- **The firewall of Vercel:** it can limit a route, but it does not see who goes straight to the API.

## Consequences

- The same secret is in two places, and the order matters when it is set or changed. `docs/deployment.md` has it.
- A restart of the API forgets the attempts.
- People behind one connection, such as a school, share its limit. It is high enough for a class to sign up.
