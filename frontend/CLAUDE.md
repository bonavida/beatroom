# Frontend

Use pnpm. Rules marked with ✓ are checked by Oxlint or TypeScript.

## Structure

- `src/features/<feature>/` has `components/`, `hooks/`, `utils/`, `types.ts` and `constants.ts`, each only when needed. Group components in subfolders when there are many.
- `src/pages/` has one component per page, which puts features together, and `src/router.ts` gives each one its address. Every page calls `usePageTitle` and has an `h1` with `tabIndex={-1}`, which takes the focus after a navigation. What only pages share goes in `src/pages/components/` and `src/pages/hooks/`.
- Features never import each other. ✓ What they share goes in `src/store/`, `src/components/` or `src/utils/`, which never import features. ✓ A new feature needs its own override in `.oxlintrc.json`.
- `src/pattern/` and `src/audio/` never import React, the store or features. ✓
- In `src/audio/`, `playback/` decides what sounds and when, `sound/` makes it, and `kits/` has one file per kit.
- One component per file. Its props stay next to it; every other type goes in `types.ts`, and constants in `constants.ts`. Three exceptions stay where they are: lookup tables of functions, the fine tuning of a sound, and modules that are mostly data, such as a kit or the example beat.
- Import with `@/` across folders and `./` within one. ✓ No `index.ts` files that re-export. ✓
- camelCase for modules, PascalCase for components, `useX` for hooks. ✓ (casing)
- Two modules in a folder never differ only in case, because macOS and Windows confuse them. ✓ (`make check-names`)
- Tests go in a `__tests__` folder inside the folder they cover, named after the file they test.

## Code

- Arrow functions, with implicit return when the body is a single expression. ✓
- Array methods over `for` loops.
- Object lookup maps over `switch`, except an exhaustive `switch` over a discriminated union with a `never` check.

## TypeScript

- No `any`: use `unknown` with type guards (`value is X`). ✓
- `interface` for object shapes and props; `type` for unions, intersections and aliases. ✓
- Union types or `as const` objects instead of `enum`. ✓
- Annotate parameters and the return type of exported functions ✓; let inference handle the rest.
- `import type` and `export type` for types. ✓
- Descriptive generic names (`Item`, not `T`), constrained with `extends` when needed.
- Prefer `undefined` for optional values, but keep `null` where the API returns it.

## React

- Function components with typed props, no `React.FC`. Keep them small, and move reusable logic into hooks.
- State: local first, derive instead of storing, and Context only for state that is really shared. The pattern and playback live in Zustand, because the audio engine reads them from outside React.
- Requests throw an `ApiError` when they fail, through `getData` or `checkDone` in `src/api/request.ts`. A page that needs data loads it in its route, which also handles a missing session or project.
- Components never call the API directly. Each feature has an `api.ts` with TanStack Query hooks, which use `src/api/client.ts` and types from the generated schema.
- Memoize only for a measured performance problem, or when a stable reference matters.
- Never use the index as key in lists that can reorder. ✓
- Asynchronous interface always has loading, error and empty states, with friendly messages.

## Styling and accessibility

- Tailwind, mobile first. CSS variables for theme tokens. Inline styles only for dynamic values.
- Semantic HTML, everything usable with a keyboard, and sufficient color contrast.
