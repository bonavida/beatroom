# Phase 4: real-time collaboration

Release: `v0.4.0`. Scope and exit criteria come from the [roadmap](../roadmap.md); this spec settles how
it behaves and how it is built.

## Goal

Someone sends a link to a friend, who opens it and changes the beat with them a few seconds later, without
an account.

## Behavior

### Inviting

- _Share_ has two links: one to listen, as today, and one to edit together. Each is turned on and off on
  its own.
- Anyone who opens the second link can edit, with or without an account.
- Turning it off breaks the link and removes the guests who are in the room. Turning it on again creates a
  different link.
- Guests can change everything in the beat. Only the owner can rename it, share it or delete it.

### Making a beat together

- Each change appears on every screen in a moment, and at once for whoever makes it.
- If two people change the same cell or control, the last one to reach the server wins. Changes to
  different ones never affect each other.
- _Undo_, after _Clear_, brings the steps back without touching those added since then, also by others.
- Everyone plays and stops the beat on their own. What is shared is the pattern, not the playback.

### Seeing the others

- Each person has a mark with a shape and a color of the poster, and a name: their username, or _Guest_ and
  a number.
- The step that someone points at, or reaches with the keyboard, shows their mark. A position in pixels
  would point at something else on a phone, where the grid has another size.
- If they are in another section, their mark is next to its name.
- A room has up to 8 people. The next one is told that it is full.

### Losing the connection

- The beat can still be edited and played. The page says that it is reconnecting, and does it on its own.
- On coming back, it receives what others changed and sends what was missing.
- _Saved_ means that the change is in the database. Leaving the page gives a warning only if the server does
  not have the change yet, because from then on it saves it on its own.
- With the same project open in two tabs, both stay the same. This replaces the limit of phase 3.

### Accessibility and phones

- Shape and name tell people apart, not only color.
- Someone joining or leaving is announced politely. Each change is not, because there would be too many.
- Marks do not cover the steps or get in the way of a tap, and do not move for those who prefer less motion.

## Design

### The room

- A room is the pattern of a project in the memory of the server, with the people connected to it. It
  opens with the first person and closes after the last one leaves.
- The server validates each change, applies it and sends it to everyone in the same order. This is enough
  for all the screens to end up the same. See [decision 8](../decisions/0008-collaboration.md).
- The project page always uses a room, also for one person, so there is one way of saving and not two.

### Changes

A change says how something ends up, not how it moves: "kick, step 3, on", and never "switch step 3".
Applying it twice gives the same result.

| Change                           | Content                                                         |
| -------------------------------- | --------------------------------------------------------------- |
| `step`                           | A drum track, a step, and on or off                             |
| `note`                           | A melody track, a step, and a row or none                       |
| `volume`, `muted`                | A track and its value                                           |
| `tempo`, `swing`, `kit`, `scale` | The value                                                       |
| `clear`                          | Nothing: it empties every step                                  |
| `restore`                        | The pattern from before clearing: its steps fill the empty ones |

Both sides apply them, in Python and in TypeScript. As with the pattern, one example file is checked by the
tests of both.

### In the browser

1. A change is applied at once, and kept in a list with a number.
2. The server sends it back in its place among those of the others. The browser applies it to the last
   version of the server, and then the changes that are still on their way on top.
3. When the server says that a number is saved, the browser forgets it.

After reconnecting, the browser receives the whole pattern and the last of its numbers that the server
knows, and sends the following ones. If the server restarted, it knows none, and each browser sends
everything that was not saved. Those changes are not lost, but they may arrive in a different order: for the
same cell, an earlier change could win.

Changes are sent at most 20 times a second. A new one takes the place of an earlier one to the same thing, so
a slider sends only its last value, and coming back after a while does not send every step of the way.

### Messages

| From the browser                             | From the server                                                                                                                    |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `join`: the ticket, and a secret of the page | `welcome`: the name, pattern, people, and last known number                                                                        |
| `change`: a number and the change            | `change`: who made it, its number and the change                                                                                   |
| `place`: a section and a step                | `place`: who, and where                                                                                                            |
| `ping`, every 20 seconds                     | `pong`                                                                                                                             |
|                                              | `saved`: the last number of this browser that is in the database                                                                   |
|                                              | `people` and `renamed`, when they change                                                                                           |
|                                              | `bye`: why coming back would not help: the room is full, the link was turned off, the project was deleted, or the page is outdated |

They are JSON, described with Pydantic and added to the OpenAPI schema as a webhook. The generator that
exists already writes their types, and CI fails if they are out of date.

### Connecting

- The browser connects to the API directly, because Vercel does not forward WebSockets.
- The session cookie belongs to the address of the app, so it is not sent there. Instead, the browser asks
  for a **ticket** through the usual address: it is random, works once and lasts 30 seconds.
- The ticket goes in the first message and not in the address, which ends up in logs.
- Without an answer to a `ping` in 10 seconds, the browser considers the connection lost. It tries again
  after 1 second, waiting longer each time up to 10, and at once when the network comes back.

### Data and API

`projects` gets one column: `invite_token`, unique and empty by default.

| Route                                     | Use                                           |
| ----------------------------------------- | --------------------------------------------- |
| `PUT`, `DELETE /api/projects/{id}/invite` | Turn the link to edit on and off              |
| `POST /api/projects/{id}/ticket`          | A ticket for the owner                        |
| `POST /api/invites/{token}/ticket`        | A ticket for a guest, with or without account |
| `WebSocket /api/room`                     | The room of the ticket                        |

- `PATCH /api/projects/{id}` only changes the name. The pattern is changed in the room.
- Renaming, deleting and turning off the link tell the room, if it is open.

### Saving

- The room saves 1 second after the first change that is not saved, so at most once a second. It also saves
  when the last person leaves and when the server shuts down.
- If the database does not answer, it tries again every 5 seconds, and the changes stay in memory.
- An open room without changes makes no queries, so the database can sleep.

### Limits

- 8 people in a room, 100 connections in total and messages of up to 4 KB.
- Each person can send 40 messages a second. The rest wait their turn instead of being rejected, because a
  page that comes back after a while has many to send.
- Someone too slow to receive the messages is disconnected, instead of slowing down the rest. They reconnect
  on their own.

### Interface

Chosen in a prototype that could be used, with simulated people:

- Each person has one of 8 marks: a square of ink with a shape that no drum has, so it never looks like a step.
- A frame in their color goes around the step where they are, with the mark on its corner. Two other versions
  were tried: only the mark is hard to follow, and the name covers the step above.
- The marks of the others are next to _Share_, and open the list with names and sections. Someone alone sees
  nothing new.
- _Share_ has two links: _Make it together_ and _Just listen_.
- The page for guests is `/join/{token}`. It goes straight to the beat, without its name to edit or its links.
- When the room will not come back, a notice under the title says why, and the beat stays on screen.

### New dependencies

None. FastAPI and Uvicorn already support WebSockets, and so does the browser.

## Tests

| Level       | Cases                                                                                                                          |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Unit        | Each change, on both sides; changes on their way with others arriving in between; what is sent again; tickets and limits       |
| Integration | Two people in a room with a real PostgreSQL; a link turned off; a used or expired ticket; a restart of the server; a full room |
| Convergence | Many random changes from several people, with lost connections: every screen ends up the same, and the same as the database    |
| End-to-end  | Two browsers, one without an account, edit at once and end up with the same pattern; one loses the connection and recovers it  |

## Delivery

Each item is one pull request:

1. This spec.
2. Changes to the pattern on both sides. The sequencer uses them, and nothing looks different.
3. Rooms in the API: tickets, WebSocket, saving and the link to edit.
4. The project page uses its room, also with two tabs.
5. Inviting, and seeing the others, after a design review.
6. End-to-end test, README GIF and release.

## Accepted limits

- One instance of the server holds every room. With more, each room would have to live in only one, or share
  its messages through something like Redis.
- While a new version is deployed there are two instances for a moment, and someone who joins then can end up
  in a different room from the rest. The last one to save wins.
- A network that blocks WebSockets cannot save. The page says so, and the draft without an account still works.

## Out of scope

- Playing at the same time for everyone, chat, and a history of versions.
- Keeping projects of others in _My beats_, and permissions for each person. Access is the link.
- Limiting requests by address, which stays in phase 6.
