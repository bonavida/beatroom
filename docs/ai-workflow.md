# How AI is used in this project

This project is built with [Claude Code](https://claude.com/claude-code). This page records how that
works in practice, with real cases only, including the ones that went wrong.

## Process

1. Each phase has a scope and exit criteria in the [roadmap](roadmap.md) before any code is written.
2. Claude proposes an approach, which is questioned and corrected before it is built.
3. Automated checks run on every change: formatting, lint, types, tests and build.
4. Significant choices are recorded in [decisions](decisions/).
5. When a mistake could happen again, a rule goes into [`CLAUDE.md`](../CLAUDE.md).

## Setup

What Claude Code reads from this repository:

- [`CLAUDE.md`](../CLAUDE.md), with one more in `backend/` and another in `frontend/`: the conventions.
- [`.claude/settings.json`](../.claude/settings.json): the checks run without asking, adding a dependency always
  asks, and its file tools cannot open secrets or edit generated files. This prevents mistakes. It is not a sandbox:
  the code that the tests run can still reach those files.
- [A hook](../.claude/hooks/checkEditedFile.mjs) that formats and lints each file right after Claude edits it, in
  about a quarter of a second, so that mistakes are fixed while they are small.
- [Skills](../.claude/skills/) for what is done again and again: adding an endpoint, and preparing a pull request.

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

### Phase 3: a region that was not there

Claude planned to host the API in Frankfurt, next to the database. When the author opened the form to create
the service, the free plan only offered London. The numbers were still good enough, so the plan changed
instead of the service. See [decision 3](decisions/0003-hosting.md).

**Lesson:** what a provider offers is confirmed on its own screens before a plan depends on it.

### Phase 3: the screens before the code

Before building the pages, Claude made a clickable prototype of all eight. The author moved the logo so that
it is always in the same place, which left room for the name of the beat as the title of the page. Changing
it took minutes, because nothing was built on top yet.

### Phase 3: tests that pass for the wrong reason

Claude breaks the important parts of the code on purpose, and checks that a test fails. That is how it found
that a test for the order of the projects passed by luck. When saving was built, 5 of 24 faults went
unnoticed. One of them would have let the draft overwrite a beat that was already closed. The code was right, but nothing
would have warned about breaking it later. One of the tests added for them found a real error.

**Lesson:** tests written together with the code tend to confirm it. Breaking the code shows what they miss.

### Phase 4: trying collaboration alone

How it feels to share a beat cannot be judged from a drawing. Claude made a prototype of the app with
simulated people who move around and change steps, with controls to lose the connection or fill the room. The
author compared three ways to show where the others are, and chose the frame around the step. The real
server was already built by then, so only the interface was open.

### Phase 4: the pages that were already open

When the beat started to be saved through its room, Claude removed the old way of saving from the API in the
same change. Reviewing it before the merge, it noticed that a page opened before the deployment would still use
the old way, and lose changes. It was put back, and removed one deployment later.

**Lesson:** an API has clients of the previous version for as long as someone keeps a tab open. Something is
removed one deployment after its last use.

### Phase 5: the first sound was not the door

The spec said that a new sound would start at the first moment that is not silent. In the prototype, with a
simulated recording of a door, that moment was the steps before it. Claude changed it to start at the loudest
hit, and the author approved it after trying it.

**Lesson:** a rule that reads well can fail with the first realistic example. The example is part of the spec.

### Phase 5: what the tests could not see

With every test passing, Claude used the finished screen in a real browser, with the real API. When several
sounds were chosen quickly, the last choice could be lost, because the screen took a moment to mark it. The
tests waited after each click, as a patient person does. The one that was added does not wait.

### Phase 6: a check that could not fail

Claude checked the limit by address in production, with one sign-in more than it allows, and nothing was blocked. The
limit was right and the check was wrong: each request left from a different address, so the API saw 31 visitors.
Repeated on one connection, it stopped at the right attempt.

Later, a review of accessibility found no faults in 51 tries. Claude did not believe it, and planted some on
purpose. The tool found them, except for a color that it said it could not judge on that page. Only then did its
silence mean something.

**Lesson:** a check says something only after it has been seen to fail, and to pass, for the right reason.

### After v1.0: instructions need tests too

The setup was tried before it was committed. The hook failed with the first broken files: for a syntax error in
Python it told Claude that something was wrong, but not what.

Then another session used the skill for endpoints on a copy of the repository, to rename a sound. The result was
good: it even told the people in an open room about the new name. But the skill asks to break the code on purpose, to
see a test fail, and the hook had formatted the broken line. The edit that had to undo it did not find the line, and
the filter by owner was missing until the session read the file again.

**Lesson:** two instructions that work alone can get in the way of each other. The skill now undoes the change with
git, which does not depend on the text of the file.

The skill for pull requests was tried on this same change. It found that this page promised more than the
permissions can do, and the text above was corrected.
