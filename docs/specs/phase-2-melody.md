# Phase 2: melody

Release: `v0.2.0`. Scope and exit criteria come from the [roadmap](../roadmap.md); this spec settles how
it behaves and how it is built.

## Goal

Someone who knows no music theory adds a bass line and a tune to their beat, and it sounds right.

## Behavior

### Sections

- Drums, Bass and Lead are three tabs, and one is shown at a time. All of them keep sounding.
- The kit picker stays next to the tabs, because a kit also sets the tone of bass and lead.
- _Clear_ empties the three sections, and _Undo_ brings them back.

### Notes

- Bass and lead have a grid of 8 notes by 16 steps, with low notes at the bottom.
- Each track plays one note per step. Choosing another note in the same step moves it, and choosing the
  same one removes it. Adding a note while stopped previews it.
- Three scales to choose from: minor, major and Japanese. Bass and lead share the scale, so they always
  fit together.
- Changing the scale keeps the shape of the melody: each note stays in its row and takes the new pitch.
- Each track has a volume and a mute, like the drums.

### Swing

- Swing delays every second step, for all the tracks. It goes from none to a third of a step, which is the
  feel of a shuffle.
- The control shows a word instead of a number: Off, Light, Medium or Heavy.
- The grid shows it too: the width of a step is how long it lasts.
- A change applies from the next pair of steps, without restarting. Swing never changes the tempo.

### Sound

- Each kit has its own bass and lead: round for Classic, short for Funk, soft and worn for Lo-fi.
- The wobble of the lo-fi tape stays within 5 cents, so the lead never sounds out of tune.
- A new note cuts off the previous one of its track, because each track has a single voice.

### Poster

- Bass notes are bars in the second ink. Lead notes are dots joined by a line, in the color of the text.
  Both are placed by pitch, sized by volume and flash when they sound.
- The number also depends on the melody, the scale and the swing. Numbers from `v0.1.0` change, which is
  fine while no poster can be saved or shared.

### Draft

- A draft from `v0.1.0` opens with its beat, tempo, kit and mix unchanged, no melody and no swing.
- The example beat of the first visit gains a bass line, a lead and light swing.

### Accessibility and phones

- The tabs follow the usual keyboard pattern: arrow keys change section, and Tab moves into it.
- The note grid is a single tab stop with the same keys as the drums. Each cell has a spoken name such as
  "Bass, C2, step 5", and reports whether it is on.
- On narrow screens the note grid shows 8 steps at a time, with a button for each half. It does not turn
  the page while playing, because a tap would land on the wrong step. Arrow keys do turn it.
- There is no horizontal scrolling at 360 px, and on a 1280 × 720 screen every section fits without
  scrolling.

## Design

### Pattern

```ts
interface Pattern {
  version: 2;
  tempo: number;
  swing: number; // 0 to 1
  kit: KitId;
  scale: ScaleId; // "minor" | "major" | "japanese"
  tracks: Record<TrackId, Track>;
  melody: Record<MelodyTrackId, MelodyTrack>; // "bass" | "lead"
}

interface MelodyTrack {
  notes: (number | null)[]; // always 16, each from 0 to 7
  volume: number; // 0 to 1
  muted: boolean;
}
```

- **A note is its row in the scale, not a pitch.** Notes outside the scale cannot be written, and changing
  the scale changes one field.
- **One list of notes per track** makes two notes in the same step impossible, so nothing has to check it.
- **Drafts are upgraded when they are read**, by a pure function from version 1 to version 2. The rest of
  the app only knows the current version.

### Scales

Semitones above the root, which is always A. The 8 rows continue into the next octave.

| Scale    | Semitones  | Notes       |
| -------- | ---------- | ----------- |
| Minor    | 0 3 5 7 10 | A C D E G   |
| Major    | 0 2 4 7 9  | A B C♯ E F♯ |
| Japanese | 0 2 3 7 8  | A B C E F   |

The bass starts at 55 Hz and the lead two octaves above, at 220 Hz. Scales of five notes have few
clashes, which is why almost any choice sounds right.

### Audio engine

- **Swing:** the scheduler still counts even steps, and only moves the second of each pair. The time of
  the next pair does not depend on swing, so it cannot drift.
- **Voices:** bass and lead are synthesized like the drums, from parameters in each kit. They skip the
  saturation of the lo-fi tape, which would blur their pitch.

### Interface

- The open section and the visible half are local state, because nothing else needs them.
- The keyboard movement of the drum grid is extended to both grids instead of written twice.

## Tests

| Level       | Cases                                                                                                                                                    |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit        | Pitch of each row in each scale; one note per step; step times with swing; tempo and swing changes while playing; draft upgrade; poster of a melody      |
| Integration | Adding, moving and removing notes with mouse and keyboard; changing section and scale; mute and volume; clear and undo across sections; a `v0.1.0` draft |
| End-to-end  | The existing flow also adds a bass note, and finds it after reloading                                                                                    |

Before the release, step times with swing are measured in a real browser, and the tuning of every note is
measured in each kit.

## Delivery

Each item is one pull request:

1. Pattern version 2, scales and draft upgrade.
2. Swing: scheduler, control and step widths.
3. Bass and lead sounds.
4. Sections and note grid, with keyboard support and phone layout.
5. Melody on the poster, and the new example beat.
6. End-to-end test, README GIF and release.

## Out of scope

- Chords, note lengths, other roots, notes outside the scale and MIDI.
- Phase 3: accounts and sharing.
- Phase 6: editing on the poster and painting notes by dragging.
