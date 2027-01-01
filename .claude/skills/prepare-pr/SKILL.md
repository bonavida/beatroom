---
name: prepare-pr
description: Check the current branch and write the title and description of its pull request, ready to paste. Use when a branch is finished, or when asked for the text of a pull request.
---

# Prepare a pull request

The author opens and merges pull requests. This prepares one, and does not create it.

1. Read every commit and the whole diff against `origin/main`, not only the last change.
2. Look for what should not be there: secrets, debug code, unrelated changes, and generated files out of date.
3. Check that the docs still tell the truth: the README, `docs/roadmap.md` and `docs/decisions/`.
4. Run `make check`, and `make e2e` if the change reaches a critical flow.
5. Answer with the branch, the title and the description, each in its own block to copy.

The title has the format of the commits, such as `feat(backend): choose the sounds of a beat`. The description is:

```markdown
## What

What changes for whoever uses or maintains the app, and why. Not a list of files.

## How it was checked

- Only what was really run or tried for this branch, with its result.
- What could not be checked, and how to do it.
```

After it, in the chat, mention anything to do before or after the merge, such as an environment variable: merging
into `main` deploys.
