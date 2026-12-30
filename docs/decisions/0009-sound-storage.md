# 9. Sounds in the database

**Status:** accepted

## Context

From phase 5, people add short sounds of their own. Each one is a file of up to 176 KB that never changes. The
app has to stay free, and only some people can hear each sound.

## Decision

**The sounds are stored in PostgreSQL**, in a column of bytes, and the API serves them.

- A sound, its owner and the beats that use it are deleted together, with the rules that the database already has.
- The API checks the access in the same place as for a project.
- There is no other service to configure, in production or in development.

## Alternatives

- **Cloudflare R2:** 10 GB and free downloads, but it is another account, another key and another service to fake in
  the tests, and what goes over the free limits is charged. This is the next step if the database becomes too
  small.
- **Vercel Blob:** another service too, and it is blocked for up to 30 days after going over its free limits.
- **The disk of the API:** it is erased with each deployment.

## Consequences

- The free database has 1 GB, for beats too. A limit on the total number of sounds leaves room for them.
- It also has 5 GB of downloads a month, and stops until the next month after that. Browsers keep each sound so
  that they ask for it once.
- Only two functions read and write the samples, so moving them elsewhere changes little.
