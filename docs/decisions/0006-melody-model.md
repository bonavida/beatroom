# 6. Melody model

**Status:** accepted

## Context

Bass and lead have to sound right for people who know no music theory. Patterns were already being saved
in browsers by `v0.1.0`, and phase 3 will store them in a database, so changing their shape gets more
expensive with time.

## Decision

- **Store a note as its row in a scale**, from 0 to 7, and the scale once for the whole pattern.
- **Keep one list of notes per track**, with one note or none in each step.
- **Upgrade old patterns when they are read.** A pure function turns version 1 into version 2, and the rest
  of the app only knows the current version.

## Alternatives

- **MIDI pitches:** the standard, but every note would have to be checked against the scale, and changing
  the scale would mean rewriting the melody.
- **A grid of on and off cells, like the drums:** simpler to draw, but two notes could be on in the same
  step, and something would have to prevent it.
- **Accept both versions everywhere:** no upgrade needed, at the cost of a check wherever a pattern is used.

## Consequences

- Changing the scale changes one field, and the melody keeps its shape.
- Notes outside the scale and chords cannot be stored. Adding them would need a new version.
- Each new version adds a step to the upgrade, which has to be kept while old patterns may exist.
