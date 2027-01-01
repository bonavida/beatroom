# Phase 5: your own sounds

Release: `v0.5.0`. Scope and exit criteria come from the [roadmap](../roadmap.md); this spec settles how
it behaves and how it is built.

## Goal

Someone records a door closing with their phone, uses it as the snare, and sends the beat to a friend who
hears it too.

## Behavior

### Adding a sound

- A sound comes from a file or from the microphone, and lasts up to 2 seconds.
- Files can have any format that the browser can play, and up to 5 MB. A longer one is not rejected: the person
  chooses which 2 seconds to keep, starting where the loudest hit begins. The first thing that is heard is often
  something else, such as steps before the door.
- Before saving, they can move the start and the end, listen to the result and give it a name.
- The microphone is asked for only after pressing _Record_, and closed as soon as the recording ends. It stops
  on its own after 10 seconds.
- Each account can have 10 sounds, which can be used in all its beats.

### Using it

- Each drum track plays the sound of its kit or one of the sounds of the owner. The track says which one.
- Changing the kit changes the tracks with a sound of the kit, and leaves the others.
- The sound keeps the volume and mute of its track, the accents of the kit and the tape of the lo-fi one.
- When the same track sounds again, it cuts what was left of the previous time. The hats still cut each other.
- The poster does not change: its shapes belong to the tracks.
- Duplicating a beat keeps its sounds.
- Deleting a sound asks for confirmation, says how many beats use it, and leaves their tracks with the sound of
  the kit.

### With other people

- A sound is private. It can also be heard by whoever opens a beat that uses it, through either of its two links.
- Only the owner of the beat chooses its sounds, from their own. Guests hear them and change everything else.
- A change of sound reaches everyone in the room, like a new name does.
- Turning off a link also stops access to the sounds through it. Someone who already heard one may still have a
  copy, as with anything that is played in a browser.

### Without an account

- The draft only has the sounds of the kits. Choosing another one explains that it needs a saved beat.

### If something fails

- While a sound is on its way, or if it does not arrive, its track plays the sound of the kit. The beat never
  waits.
- A file that is not audio, an empty recording, a microphone that is blocked or missing, and a full account each
  have their own message.

### Accessibility and phones

- Choosing the 2 seconds works with the keyboard, with two sliders that say the time.
- Recording says when it starts and ends, not only with color.
- Everything works from 360 px, including recording.

## Design

### One format

- **The browser does the conversion.** It already knows how to decode every format it plays, so the server needs
  neither FFmpeg nor a library. It cuts the chosen part, mixes it to one channel, evens out the volume, and sends
  a WAV file with 16 bits and 44,100 samples per second: 176 KB for 2 seconds.
- **The server trusts nothing.** It reads the file with the `wave` module of Python, and rejects any other
  format, length or size. It stores only the samples and writes the header itself, so nothing else can hide in
  the file.

Checked in Chromium before writing this: MP3, M4A and WAV files, and a recording, all end up as a file that the
server accepts.

### Data

Stored in PostgreSQL. See [decision 9](../decisions/0009-sound-storage.md).

| Table            | Columns                                                                                   |
| ---------------- | ----------------------------------------------------------------------------------------- |
| `sounds`         | `id`, `owner_id`, `name`, `samples` (`bytea`), `created_at`                               |
| `project_sounds` | `project_id` and `track` (primary key), `sound_id`. Deleting a sound deletes its rows too |

- **The pattern does not change.** It would need a new version, and references inside JSON that the database cannot
  check. With a table, deleting a sound gives each track back to its kit, and nothing is left pointing at it.
- The samples are only read to play them, never with a list.

### API

| Route                                             | Use                                                    |
| ------------------------------------------------- | ------------------------------------------------------ |
| `GET /api/sounds`                                 | The sounds of the account, and how many beats use each |
| `POST /api/sounds?name=…`                         | Add one. The body is the WAV file                      |
| `DELETE /api/sounds/{id}`                         | Delete it                                              |
| `GET /api/sounds/{id}/audio`                      | Hear one of your own                                   |
| `PUT`, `DELETE /api/projects/{id}/sounds/{track}` | Choose the sound of a track, or go back to the kit     |
| `GET /api/shared/{token}/sounds/{id}/audio`       | Hear one of a beat with the link to listen             |
| `GET /api/invites/{token}/sounds/{id}/audio`      | The same, with the link to edit                        |

- The last two only give the sounds that the beat uses now. Any other answers 404, the same as one that does not
  exist.
- A project includes its sounds: for each track that has one, its id and name. Creating a project accepts them
  too, for duplicating.
- A sound never changes, so the browser keeps it for a year, privately, and does not ask for it again.
- The body is cut off as soon as it is too large, without trusting the size that it claims to have.

### The room

- `welcome` includes the sounds of the beat, and a new message, `sounds`, sends them all when one changes.
- They are chosen with a normal request and not with a change in the room, so a guest has no way to do it. The room
  only passes it on, as with a new name.

### Playing

- The sounds of a beat are loaded when it opens, not on _Play_.
- The engine receives them next to the pattern. A track with a loaded sound plays it, and any other plays its kit,
  through the same volume, tape and compressor.

### Limits

- 10 sounds in each account and 3,000 in total, about 530 MB. The free database has 1 GB and stops accepting data
  when it is full, which would also stop beats from being saved.
- Free downloads from the database are 5 GB a month, about 28,000 sounds. The copy that each browser keeps is what
  makes that enough.

### New dependencies

None. The browser decodes and records, and Python reads WAV files.

## Tests

| Level       | Cases                                                                                                                        |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Unit        | Cutting, mixing and evening out the volume; finding the first sound; writing the file; which sound a track plays             |
| Integration | Files that are too long, too large, empty or not audio; limits; deleting a sound in use, also with an open room; duplicating |
| Permissions | A sound of someone else, of a beat that no longer uses it, through a link that was turned off, and chosen by a guest         |
| End-to-end  | Someone puts a file on a track, and a listener without an account receives it                                                |

The end-to-end test is one more than the roadmap planned. The conversion only exists in a real browser, so nothing
else can prove it.

## Delivery

Each item is one pull request:

1. This spec.
2. Sounds in the API: adding, listing, hearing and deleting them.
3. Sounds in a beat: tracks, both links, duplicating and the room.
4. The engine plays them.
5. Choosing, adding and cutting a sound, after a design review.
6. Recording.
7. End-to-end test, README GIF and release.

If the phase grows, recording is the first thing to leave out.

## Accepted limits

- The accepted files depend on the browser.
- Someone who opens many accounts could use up all the space for sounds. Beats would still be saved. Limiting
  requests by address stays in phase 6.
- Without a connection, sounds cannot be added or changed.

## Out of scope

- Sounds for bass and lead, longer ones, effects, and changing a sound after saving it.
- Sharing sounds between accounts, or a public library.
