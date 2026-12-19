# Fretwise engineering standards

Keep this short. Architecture lives in `ARCHITECTURE.md`. Interface values live in `DESIGN.md`.

## Principles

- Prefer the existing architecture over a new framework.
- Keep musical rules in plain TypeScript that can run without React.
- Change only what the task needs.
- Prove the change with typecheck, lint, the relevant validators, and a browser check when UI changed.

## TypeScript

- Do not use `any`.
- Keep domain types next to the domain they describe.
- Parse persisted and external data from `unknown`.
- Avoid unsafe assertions. If a cast is required, keep it at the boundary and validate first.

## React

- Keep module UI in the module folder.
- Derive values during render. Do not copy them into extra state.
- Use effects for subscriptions, audio, and storage sync, and clean them up.
- Do not add memoization unless a measured or obvious render cost exists.
- Prefer composition when a component is collecting boolean flags. Do not invent a compound-component API for a one-off control.

## Domain

- Reuse `web/src/theory/pitch.ts` for pitch class, spelling, and standard guitar strings.
- Reuse `fretboard-module/theory.ts` for formula parsing and scale/chord lookup.
- Reuse `Fretboard.tsx` for neck display unless the existing board cannot show the required shape.
- Reuse the rhythm engine for transport, tempo maps, and click playback.
- New modules should add their own theory file only for rules the shared engines do not already cover.
- Include known musical examples in validators: intervals, enharmonics, inversions, tunings, fretboard positions.

## Storage and errors

- Keep existing `unfret-*` keys.
- Validate stored JSON and recover to a default store.
- Do not swallow unexpected errors in UI logic. Storage quota and private-mode failures may fall back, as the current loaders do.
- Leave application state consistent after a failed action.

## Dependencies

Check the current stack first. Do not add a library for a small helper.

This is a Vite client app. Ignore Next.js server rules from generic React skills unless the project actually gains a server.

## Workflow

1. Read `ARCHITECTURE.md`, and `DESIGN.md` for UI work.
2. Inspect the modules the change will touch.
3. Reuse existing domain functions and components.
4. Implement the smallest complete change.
5. Add or update the module validator with independent expected results.
6. Run `npx tsc -b`, `npm run lint`, and the relevant `validate:*` scripts from `web/`.
7. If UI changed, check the affected routes in the browser.
8. Report what ran and what could not be verified.

## Skills

Use these when the task matches:

- `better-design` for interface work
- `web-design-guidelines` for UI review
- `vercel-react-best-practices` for React performance, adapted to this Vite app
- `vercel-composition-patterns` when a component API is getting hard to use
