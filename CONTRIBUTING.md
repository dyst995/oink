# Contributing to Fretwise

## Before coding

1. Read `ARCHITECTURE.md`.
2. Read `ENGINEERING.md`.
3. Read `DESIGN.md` before any UI change.
4. Inspect the module you are changing and the shared engines it already uses.

## Commands

Run these from `web/`:

```
npm run dev
npm run lint
npm run build
npm run validate:arpeggios
```

Use the `validate:*` script that matches the module. Add checks for new musical rules.

## Rules that must hold

- Do not rename `unfret-*` storage keys.
- Do not add a second fretboard implementation when the shared board can do the job.
- Do not restyle the app unless the task is a UI change, and then follow `DESIGN.md`.
- Do not commit unless asked.

## Done means verified

A change is not done because it compiles. Run typecheck, lint, the relevant validators, and a browser check for UI work. If a check cannot run, say so.
