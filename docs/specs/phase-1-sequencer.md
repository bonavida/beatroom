# Phase 1: single-user sequencer

Release: `v0.1.0`. Scope and exit criteria come from the [roadmap](../roadmap.md); this spec settles how
it behaves and how it is built.

## Goal

Someone opens the demo, presses play and hears a beat within seconds. They can change it without reading
any instructions, and it is still there when they come back.

## Behavior

### Grid

- 6 tracks of 16 steps: kick, snare, clap, closed hat, open hat and low tom.
- Clicking or tapping a step turns it on or off. Turning a step on while stopped previews its sound.
- Steps are grouped in fours, and the step being played is highlighted.
- The first visit starts with an example beat, so pressing play is never silent.
- _Clear_ empties the grid and offers _Undo_ until the next change.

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

Pure functions over plain data, so the same shape can be stored by the API in phase 2 and sent to other
people in phase 3.

```ts
interface Pattern {
  version: 1;
  tempo: number;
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
- **Sounds:** each one is synthesized from oscillators and filtered noise. There are no audio files to
  download or license.
- **Highlight:** the grid follows the audio clock rather than the timer, so sound and image stay together.
- The audio context is created on the first click, because browsers block sound before that.

### Interface

- A Zustand store holds the pattern and whether it is playing. The engine subscribes to it.
- The step being played changes many times a second, so it is kept out of the pattern and only the
  affected column renders again.
- The API status leaves the page until phase 2, because the public demo has no backend yet.

## Tests

| Level       | Cases                                                                                                            |
| ----------- | ---------------------------------------------------------------------------------------------------------------- |
| Unit        | Step times; tempo change while playing; loop from step 16 to 1; late wake-ups; pattern changes; draft validation |
| Integration | Toggling steps with mouse and keyboard; mute and volume; clear and undo; damaged draft                           |
| End-to-end  | One flow: create a pattern, play it, see the highlight move, stop, reload and find the pattern there             |

The scheduler takes its clock and its timer as arguments, so unit tests control time and need no real
audio. Before the release, timing is also measured in a real browser while editing and changing tempo.

## Delivery

Each item is one pull request:

1. Pattern model and example beat.
2. Scheduler and sounds.
3. Grid and controls, playing sound.
4. Draft, keyboard support and phone layout.
5. End-to-end test in CI, public demo, README with GIF, and release.

## Out of scope

Accounts, sharing, recording, uploading sounds, swing, several patterns or songs, and more than 16 steps.
