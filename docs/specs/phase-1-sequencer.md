# Phase 1: single-user sequencer

Release: `v0.1.0`. Scope and exit criteria come from the [roadmap](../roadmap.md); this spec settles how
it behaves and how it is built.

## Goal

Someone opens the demo, presses play and hears a beat within seconds. They can change it without reading
any instructions, and it is still there when they come back.

## Behavior

### Grid

- 6 tracks of 16 steps: kick, snare, clap, closed hat, open hat and low tom.
- Three kits change how the six tracks sound: a classic electronic one, a dry funk one and a lo-fi one.
  Changing the kit keeps the steps and the mix, and works while playing.
- The lo-fi kit sounds like worn tape: saturated hits, a soft hiss that is heard only while playing, and
  hats of uneven strength. Filtering out the highs is not enough, because it only sounds dull.
- Clicking or tapping a step turns it on or off. Turning a step on while stopped previews its sound.
- Steps are grouped in fours, with the beats numbered 1 to 4, and the step being played is highlighted.
- The first visit starts with an example beat, so pressing play is never silent.
- _Clear_ empties the grid and offers _Undo_ until the next change.

### Poster

- The beat prints its own poster, which changes with every edit. Each instrument has its own shape, in one
  of two inks that mix where they overlap.
- Volume changes the size of a shape, so similar beats still give different posters. A muted track is not
  printed.
- Each poster has a number derived from the pattern: the same beat always gives the same number.
- Shapes flash when they sound.
- The title is at the top left, with the theme picker and the poster number at the top right. The poster
  goes below them, across the full width.
- The grid is where the work happens, so it comes first: on a 1280 × 720 screen, the poster, the controls
  and the whole grid are visible without scrolling.
- The poster is decorative for assistive technology, because the grid already holds the same information.

### Themes

- Three themes: Light, Dark and Yellow. The first visit follows the light or dark setting of the device.
- A choice made in the app is remembered, and is applied before the first paint so the page does not flash.

### Playback

- Play starts from step 1 and loops until stopped.
- Tempo goes from 60 to 200 BPM, 100 by default. A change applies from the next step, without restarting.
- Each track has a volume and a mute.
- A closed hat cuts off a ringing open hat, as on a real drum machine.
- Playback continues steadily when the browser tab is in the background.

### Draft

- Every change is saved in `localStorage` and restored on the next visit.
- If the saved draft is missing, damaged or from an unknown version, the example beat is loaded.
- If storage is unavailable, the sequencer still works and simply does not remember changes.

### Accessibility and phones

- Everything works with a keyboard. The grid is a single tab stop: arrow keys move between steps, and
  Space or Enter toggles one.
- Each step has a spoken name such as "Kick, step 5", and reports whether it is on.
- State is never shown by color alone, and animations respect reduced motion.
- On narrow screens each track shows its steps as two rows of eight, with no horizontal scrolling at
  360 px.

## Design

### Pattern

Pure functions over plain data, so the same shape can be stored by the API in phase 3 and sent to other
people in phase 4.

```ts
interface Pattern {
  version: 1;
  tempo: number;
  kit: KitId;
  tracks: Record<TrackId, Track>;
}

interface Track {
  steps: boolean[]; // always 16
  volume: number; // 0 to 1
  muted: boolean;
}
```

### Audio engine

The engine lives in `src/audio` and does not import React.

- **Scheduler:** JavaScript timers are too imprecise to play notes directly. A timer wakes every 25 ms and
  schedules every step that falls in the next 100 ms on the Web Audio clock, which is sample-accurate.
- **Timer:** it runs in a Web Worker, because browsers slow down page timers in background tabs.
- **Late wake-ups:** if the timer wakes too late, missed steps are skipped, never played in a burst.
- **Edits:** the scheduler reads the current pattern when it schedules each step, so an edit is heard at
  most about 100 ms later.
- **Sounds:** each one is synthesized from oscillators and filtered noise, and a kit is a set of parameters
  for the same six voices. There are no audio files to download or license.
- **Highlight:** the grid follows the audio clock rather than the timer, so sound and image stay together.
- The audio context is created on the first click, because browsers block sound before that.

### Visual design

Type is Jost, served by the app itself. Each theme is a set of CSS variables with the same names, so
components never mention a color, and adding a theme means adding one set.

| Theme  | Background | Ink A     | Ink B     | Text      | Empty step |
| ------ | ---------- | --------- | --------- | --------- | ---------- |
| Light  | `#ffffff`  | `#0a66f0` | `#ee2a7b` | `#15131a` | `#efedf2`  |
| Dark   | `#101a52`  | `#ffdc3d` | `#ff7ab2` | `#ffffff` | `#21307d`  |
| Yellow | `#ffd60a`  | `#1f3bff` | `#ff3b6b` | `#14110a` | `#ffffff`  |

The logo is a "b" made of two poster shapes, a bar and a circle. It starts the title and is the tab icon,
and both take the colors of the current theme. The circle is larger in the icon, to be clear at 16 px.

Text has a contrast of at least 4.5:1 on the background, and inks at least 3:1 on an empty step.

The poster is an SVG drawn from the pattern by a pure function, so the same drawing can be exported in
phase 6.

### Interface

- A Zustand store holds the pattern and whether it is playing. The engine reads the pattern at every
  step, so it needs no notifications.
- The step being played changes many times a second, so it is kept out of the pattern and only the
  affected column renders again.
- The API status leaves the page until phase 3, because the public demo has no backend yet.

## Tests

| Level       | Cases                                                                                                                                      |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Unit        | Step times; tempo change while playing; loop from step 16 to 1; late wake-ups; pattern changes; draft validation; poster shapes and number |
| Integration | Toggling steps with mouse and keyboard; mute and volume; clear and undo; damaged draft; changing the kit; theme choice                     |
| End-to-end  | One flow: create a pattern, play it, see the highlight move, stop, reload and find the pattern there                                       |

The scheduler takes its clock and its timer as arguments, so unit tests control time and need no real
audio. Before the release, timing is also measured in a real browser while editing and changing tempo.

## Delivery

Each item is one pull request:

1. Pattern model and example beat.
2. Scheduler, sounds and kits.
3. Grid and controls with the three themes, playing sound.
4. Poster.
5. Draft, keyboard support and phone layout.
6. End-to-end test in CI, public demo, README with GIF, and release.

## Out of scope

- Phase 2: bass, lead and swing.
- Phase 3: accounts and sharing.
- Phase 5: recording and uploading sounds.
- Phase 6: editing on the poster, painting steps by dragging and downloading the poster.
- Not planned: several patterns or songs, and more than 16 steps.
