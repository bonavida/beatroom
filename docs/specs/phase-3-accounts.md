# Phase 3: accounts and saving

Release: `v0.3.0`. Scope and exit criteria come from the [roadmap](../roadmap.md); this spec settles how
it behaves and how it is built.

## Goal

Someone who made a beat without an account can keep it, find it on another device and send it to a friend.

## Behavior

### Without an account

- Nothing changes: the sequencer opens at once, and the draft stays in the browser.
- _Save_ asks for an account, then saves the beat and opens it. Nothing made before signing up is lost.
- If the API is down, the sequencer still works, and _Save_ says that saving is not available.

### Account

- An account is a username and a password. No email is asked for, because the app sends none.
- Usernames have 3 to 20 letters, numbers, `-` or `_`, and ignore case. Passwords have 8 to 128 characters,
  with no other rules.
- The sign-up form says that a forgotten password cannot be recovered.
- Signing in with the wrong username or the wrong password gives the same message.
- A session lasts 30 days. Signing out ends it on the server too.

### Projects

- _My beats_ shows each project as its poster, like a wall of prints, with the last edited first.
- Projects can be opened, renamed, duplicated and deleted. Deleting asks for confirmation.
- An open project saves itself shortly after each change, and shows _Saving_, _Saved_ or _Not saved_. After
  an error it tries again on its own, and leaving the page with unsaved changes gives a warning.
- With the same project open in two tabs, the last change wins. Phase 4 replaces this.
- Each account can have 100 projects.

### Shared link

- _Share_ creates a link that anyone can open without an account. It shows the poster and plays the beat,
  but changes nothing.
- The link always shows the latest version. Turning sharing off breaks the link, and turning it on again
  creates a different one.

### Accessibility and phones

- Forms work with password managers and the keyboard. Errors appear next to their field and are announced.
- After changing page, focus moves to its heading and the title of the tab changes.
- Every page works from 360 px.

## Design

### Data

| Table      | Columns                                                                                                           |
| ---------- | ----------------------------------------------------------------------------------------------------------------- |
| `users`    | `id`, `username` (unique, ignoring case), `password_hash`, `created_at`                                           |
| `sessions` | `token_hash`, `user_id`, `expires_at`                                                                             |
| `projects` | `id`, `owner_id`, `name`, `pattern` (JSONB), `share_token` (unique, empty by default), `created_at`, `updated_at` |

- **The shared link is a column, not a table**, because a project has at most one.
- **The API only accepts the current pattern version.** When the pattern changes, a migration upgrades the
  stored ones. Old drafts are still upgraded in the browser.

### API

| Route                                       | Use                                    |
| ------------------------------------------- | -------------------------------------- |
| `POST /api/users`                           | Sign up, and start a session           |
| `GET /api/users/me`                         | Who is signed in, or `null`            |
| `POST`, `DELETE /api/session`               | Sign in and sign out                   |
| `GET`, `POST /api/projects`                 | List and create                        |
| `GET`, `PATCH`, `DELETE /api/projects/{id}` | Open, rename or save, and delete       |
| `PUT`, `DELETE /api/projects/{id}/share`    | Turn sharing on and off                |
| `GET /api/shared/{token}`                   | Read a shared project, without account |

- Duplicating is creating a project with the same pattern, so it has no route of its own.
- Someone else's project answers 404, the same as one that does not exist.
- The pattern is validated in full: sizes, ranges and known names. One example file is checked by the tests
  of both sides, so the two definitions cannot drift apart.

### Security

- **Passwords** are hashed with Argon2id, with the minimum parameters that OWASP recommends (19 MiB and 2
  passes), outside the event loop.
- **Sessions** are random tokens in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie. The database only has
  their hash. Unlike a signed token such as a JWT, a session can be ended at once.
- **Requests from other sites** cannot change anything: the browser does not send them the cookie, and the
  API has no CORS headers.
- **Guessing passwords** is slowed down: after 10 failures in 15 minutes, a username has to wait. The rest
  of the rate limiting stays in phase 6.
- **Responses are never cached.** Vercel caches proxied responses when their headers allow it, so the API
  sends `Cache-Control: no-store`.

### Hosting

The browser only talks to Vercel, which forwards `/api` to the API. Everything is on one origin, as in
development, so the cookie needs no special setup. See [decision 3](../decisions/0003-hosting.md).

### Interface

- Pages: `/` for the draft, `/sign-up`, `/sign-in`, `/beats`, `/beats/{id}` and `/shared/{token}`.
- The sequencer keeps reading the pattern from its store. What changes is where the pattern is saved: the
  browser for the draft, and the API for a project. The store puts the draft aside while a project is open.
- Saving sends one request at a time, so an old version never arrives after a new one.

### New dependencies

| Package                  | Why                                                                    |
| ------------------------ | ---------------------------------------------------------------------- |
| `alembic`                | Database migrations, by the authors of SQLAlchemy                      |
| `argon2-cffi`            | Password hashing, which should never be written by hand                |
| `@tanstack/react-router` | Pages, as settled in [decision 4](../decisions/0004-code-structure.md) |

## Tests

| Level       | Cases                                                                                                                                 |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Unit        | Pattern validation; session expiry; when to save and when to retry                                                                    |
| Integration | Each route with a real PostgreSQL; another account on every project route; an expired session; forms, list and saving with a fake API |
| Migrations  | Applied from scratch in CI, and compared with the models                                                                              |
| End-to-end  | Make a beat, sign up, save it, and open it again after signing out and in                                                             |

## Delivery

Each item is one pull request:

1. Deployment of the API as it is today, behind the public address of the app. It proves the hosting before
   anything depends on it.
2. Accounts and sessions in the API, with migrations.
3. Projects and shared links in the API.
4. Pages, sign-up and sign-in, after a design review.
5. _My beats_, saving, and the draft that becomes a project.
6. The shared page.
7. End-to-end test, README GIF and release.

## Out of scope

- Email, password recovery, and signing in with Google or GitHub.
- Changing the username or password, and deleting the account from the app.
- Copying a shared project into your own, which stays in the list for after `v1.0`.
- Phase 4: editing together and invitation links.
