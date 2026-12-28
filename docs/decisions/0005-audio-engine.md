# 5. Audio engine

**Status:** accepted

## Context

A beat has to stay steady while the page draws, reacts to edits or sits in the background. JavaScript
timers cannot promise that: they wake up late whenever the browser is busy.

## Decision

- **Schedule ahead on the Web Audio clock.** A timer wakes every 25 ms and hands over the steps due in the
  next 100 ms, each with its exact time. The timer can be late; the sound is not.
- **Run that timer in a Web Worker**, because browsers slow down the timers of background pages.
- **Synthesize every sound.** A kit is data: a list of tones and noises for each track.
- **Keep the scheduler free of Web Audio.** It receives its clock and its timer, so unit tests move time by
  hand and run in milliseconds.

## Alternatives

- **`setInterval` for each step:** the simplest option, but every delay of the page is heard.
- **Tone.js:** it solves scheduling and synthesis, but it is a large dependency for one loop of 16 steps,
  and it would hide the most interesting part of the project.
- **Audio files:** more realistic sounds, at the cost of downloads and licenses.
- **An `AudioWorklet` that generates everything:** immune to a frozen page, but the synthesis would have to
  be written sample by sample.

## Consequences

- An edit is heard up to 100 ms after it is made.
- If the page freezes for longer than the lookahead, there is a gap, and the beat resumes in time.
- Measured on the production build in Chromium, with the page blocked for 60 ms at a time: steps were at
  most 0.05 ms away from their time. After a freeze of 900 ms, playback resumed on the beat.
