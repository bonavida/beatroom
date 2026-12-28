# How AI is used in this project

This project is built with [Claude Code](https://claude.com/claude-code). This page records how that
works in practice, with real cases only, including the ones that went wrong.

## Process

1. Each phase has a scope and exit criteria in the [roadmap](roadmap.md) before any code is written.
2. Claude proposes an approach, which is questioned and corrected before it is built.
3. Automated checks run on every change: formatting, lint, types, tests and build.
4. Significant choices are recorded in [decisions](decisions/).
5. When a mistake could happen again, a rule goes into [`CLAUDE.md`](../CLAUDE.md).

## Log

### Phase 0: choosing the backend

Claude suggested Node with Fastify. It was replaced with Python and FastAPI.
See [decision 1](decisions/0001-stack.md).

### Phase 0: TypeScript 5.9 or 7

Claude decided to use TypeScript 5.9 in the whole project, because the API type generator does not
support version 7. Asked why, it tested the alternative and found that only the generator needed the
older version. The frontend uses TypeScript 7, and the generator is isolated.

**Lesson:** a conflict in one tool was treated as a constraint on the whole project. `CLAUDE.md` now
asks to check whether a conflict can be isolated first. See
[decision 2](decisions/0002-isolated-api-type-generator.md).

### Phase 1: code structure

Claude had started the backend with folders by technical layer. Asked to explain the structure before
going further, it compared both options and recommended organizing by domain, which was accepted. The
code style rules come from the author's own guidelines, and Oxlint checks as many as it can.
See [decision 4](decisions/0004-code-structure.md).

### Phase 1: visual design

Claude built three playable prototypes with different concepts and recommended one, an apartment block
where each step is a window. The author chose another, the poster, and replaced its typeface and dark
palette after comparing five options of each. The prototypes were only for deciding: none of their code
is used in the app.

### Phase 1: an out-of-tune lead

Claude cannot hear what it builds. The author listened to a lo-fi prototype and said the lead sounded out
of tune. Claude then measured its pitch, found that it drifted by up to 22 cents, and brought it down to 4.
The limit of 5 cents is now part of the plan.

### Phase 1: works on my machine

Claude named two modules `poster.ts` and `Poster.tsx`. Every test passed and the demo worked, because
they run on Linux, but the app did not load on the author's computer: macOS and Windows ignore case, so
importing one opened the other.

**Lesson:** the tests could not see a difference between operating systems. `make check` now rejects
names that differ only in case.

### Phase 2: a feature that looked like a bug

The spec said that the width of a step shows how long it lasts. The author approved it, and later moved the
swing control, saw the cells change width and asked whether it was a bug. Claude was about to remove it,
but once the reason was explained, the author chose to keep it.

**Lesson:** a sentence in a spec can be approved without being pictured. Changes in how the interface
behaves are better shown working than described.
