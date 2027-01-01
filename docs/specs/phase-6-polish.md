# Phase 6: polish and v1.0

Release: `v1.0.0`. Scope and exit criteria come from the [roadmap](../roadmap.md); this spec settles how it
behaves and how it is built.

## Goal

Someone who has never heard of Beatroom opens the link, makes a beat in under a minute, and leaves with
something to keep: its poster and its sound.

## Behavior

### Painting steps

- Pressing a step and dragging over others gives them all the state of the first one: it fills or it erases.
- With a mouse it works in any direction. With a finger it works sideways, and dragging up or down still scrolls
  the page.
- In bass and lead, it draws the melody: each step takes the note under the pointer. Starting on a note that is
  already there erases.
- A press without dragging does the same as now, and so does the keyboard. Only the first step is heard, so that
  a fast drag is not a burst of sounds.

### Taking the beat away

- Anyone who can open a beat can download it: the owner, a guest, someone who only listens, and a visitor with an
  unsaved one.
- **The poster** is a PNG image of 2,400 by 3,200 pixels, in the colors of the theme in use, with the name of the
  beat, its number and the name of the app. A long name gets smaller instead of being cut.
- **The sound** is a WAV file with the beat played 8 times, and the last notes fading out. It has everything that
  is heard in the app: volumes, swing, the kit and the sounds of one's own. Muted tracks stay out.
- Both are named after the beat.

### The first minute

- The page opens with a beat already made, as it does since phase 1, so there is no separate sample project.
- A link to Beatroom shows its name, a description and a poster where it is pasted.

### Fair use

- Creating accounts and signing in are limited for each internet address. Who goes over the limit is told how long
  to wait.

## Design

### Painting

- It starts when the pointer reaches a second step, so a normal press never changes. The step under the finger is
  looked up by position, because a finger keeps sending its events to the first one.
- Each step is an ordinary change of the beat. In a room, the others see it being drawn.

### The poster as an image

- It is drawn on a canvas from the same list of shapes that the page uses, with the same way of mixing the inks.
  Turning the SVG of the page into an image was also tried. It works, but it depends on copying the computed
  styles, and an SVG used as an image cannot use the font of the page.

### The sound as a file

- The same instruments play on an `OfflineAudioContext`, which goes as fast as it can instead of in real time. There
  is no second version of any sound.

Checked in Chromium before writing this: 8 rounds at 100 BPM are 19 seconds and 1.9 MB, and take about 2 seconds to
create. The peak stays under the maximum with the three kits, so nothing distorts.

### Limits by address

- The API has two doors. The requests of the pages come through Vercel, and it is the one that knows the address of
  the visitor. The address of the API is also public, and a request sent straight to it can claim to come
  from anyone.
- Vercel adds a secret header to what it forwards. With it, the API trusts the address that Vercel gives. Without
  it, it uses the one that Northflank writes itself.
- **Without the secret configured, there is no limit by address**, because every visitor would share the one of
  Vercel. That is how development works, and it makes the order of the deployment safe.
- 20 accounts an hour and 30 attempts to sign in every 15 minutes. Addresses of IPv6 count by their first half,
  because one connection has millions of them. They live in memory, like the limit by username that already exists.
- The links are not limited: they are too long to guess. Beats and sounds already have a maximum for each account.

### Logs

- One line of JSON for each request, with its method, route, status and duration, and one for each error.
- **The route, and never the address that was asked for.** `/api/shared/{token}` is useful, and the real one would
  leave in the logs a link that opens someone's beat. No passwords, cookies, usernames or internet addresses either.

### Review

- **Accessibility:** an automatic review of every page in the three themes, and then the keyboard and a zoom of 200%
  by hand.
- **Performance:** size of the first load, time until _Play_ works, and editing a full beat while it plays on a
  slowed down processor. What is not needed at first is loaded later only if it is worth it.
- **Errors and empty states:** each page without connection, with the API down and with an expired session.
- **Browsers:** CI also runs the end-to-end tests in Firefox, and the one that plays a beat in WebKit. The others need
  an account, and WebKit does not accept secure cookies without HTTPS. All of these already pass. Firefox needs a
  virtual sound output where there is no sound card, because its audio clock does not move without one.
- **Headers:** a content security policy, and permission for the microphone only for the page itself.

### New dependencies

None. The tools of the review run once and do not stay in the project.

## Tests

| Level       | Cases                                                                                                            |
| ----------- | ---------------------------------------------------------------------------------------------------------------- |
| Unit        | Which steps a drag changes; what the poster draws; when each step of the file sounds; which address counts       |
| Integration | Painting with a pointer; both downloads; going over each limit; a false address; logs without links or usernames |
| End-to-end  | The four flows in Firefox too, and playing in WebKit                                                             |

Downloading is not a critical flow, so it does not have an end-to-end test. Both files are checked by hand in a real
browser.

## Delivery

Each item is one pull request, except the design review:

1. This spec.
2. Design review: a working prototype of painting and of both downloads.
3. Painting steps.
4. Downloading the poster.
5. Downloading the sound.
6. Limits by address, and logs.
7. Review: accessibility, performance, errors, browsers, headers and how links look.
8. README with an architecture diagram, GIF and release.

If the phase grows, painting is the first thing to leave out.

## Accepted limits

- Creating the sound takes longer on a slow phone. The page says that it is working.
- The WAV file starts from silence, so joining it with itself is not a perfect loop.
- WebKit on Linux is close to Safari, but it is not the same. Safari on a phone has to be tried by hand.

## Out of scope

- **Editing on the poster**, which the roadmap had in this phase. Its shapes overlap, and the two hats are almost in
  the same place, so a press could mean several things. The grid is right below it. It moves to after `v1.0`.
- MP3 files, each track in its own file, and MIDI.
- Accounts with an email address, and recovering a password.
