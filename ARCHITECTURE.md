# Fretwise architecture

This describes the current app. Update it when a boundary actually changes.

## Runtime

- App root: `web/`
- Stack: Vite 8, React 19, TypeScript, React Router 7
- Entry: `web/src/main.tsx` mounts `HashRouter`
- Routes: `web/src/routes.tsx`
- Shell: `web/src/layout/AppLayout.tsx`
- Dev URL: `http://127.0.0.1:5173/#/...`

There is no backend. Progress and settings live in `localStorage`.

## Layout

```
web/src/
  layout/          shell, nav, settings
  pages/           dashboard
  lib/             theme, study mode, practice focus, last theory visit
  theory/          shared pitch, spelling, and guitar-string data
  modules/         one folder per learning tool
  data/            flashcard JSON
```

## Modules

| Route | Module | Role |
| --- | --- | --- |
| `/` | `pages/IndexPage.tsx` | Dashboard over theory, ear, and funk stores |
| `/theory`, `/theory/:topicId` | `theory-module` | Curriculum, lessons, flashcards, memorization |
| `/fretboard` | `fretboard-module` | Scale explorer, shared neck, practice trainer |
| `/triads` | `triad-explorer-module` | Triad shapes and inversions |
| `/arpeggios` | `arpeggio-module` | Arpeggio explorer, inversions, practice, training |
| `/metronome` | `rhythm-module` | Metronome and rhythm trainers |
| `/funk` | `funk-module` | Funk rhythm curriculum and generator |
| `/ear` | `ear-module` | Pitch and guitar ear training |

Each module keeps UI, CSS, domain files, and usually a `scripts/validate-*.mjs` checker.

## Shared engines

These are the current shared pieces. They are not yet a single extracted package.

**Shared pitch.** `web/src/theory/pitch.ts` owns letters, pitch class, key parsing, spelling, and standard guitar strings including open MIDI. `fretboard-module/theory.ts` re-exports those primitives and still owns formula parsing and scale/chord lookup. Triads and arpeggios reuse the shared pitch core.

**Shared neck.** `fretboard-module/Fretboard.tsx` draws the interactive neck. Arpeggios and triads reuse it. Triad whole-neck and inversion cards pass fret windows, visible notes, bass outlines, and inversion regions into that board.

**Rhythm and audio clock.** `rhythm-module/theory/` and `rhythm-module/audio/engine.ts` own tempo, schedule, and the metronome transport. Funk and ear training use that engine. Ear training also has `ear-module/audio/tones.ts` for pitched tones and `detect.ts` for microphone input.

**Flashcards.** `flashcards-module` renders decks used by theory lessons.

## State and persistence

- React local state is the default.
- `MetronomeProvider` scopes rhythm settings to the metronome module.
- Cross-cutting UI flags live in `web/src/lib/`: theme, study mode, practice focus.
- Persisted keys use the `unfret-*` prefix. Do not rename them.

| Key | Owner |
| --- | --- |
| `unfret-theme` | `lib/theme.ts` |
| `unfret.text-size` | `AppLayout.tsx` |
| `unfret.nav-collapsed` | `AppLayout.tsx` |
| `unfret.theory-visit` | `lib/theoryVisit.ts` |
| `unfret.rhythm` | `rhythm-module/storage.ts` |
| `unfret.funk` | `funk-module/storage.ts` |
| `unfret.ear` | `ear-module/storage.ts` |
| `unfret.fretboard-trainer` | `fretboard-module/trainer/storage.ts` |

Loaders parse unknown JSON and fall back to a safe empty store.

## Data flow

1. Route renders a module.
2. Module reads persisted settings if it has them.
3. Domain functions compute notes, shapes, schedules, or questions.
4. UI renders the result and writes progress back to storage.

Dashboard reads theory, ear, and funk stores directly. That is a current coupling, not a shared progress API.

## Testing

There is no Vitest or Jest suite. Domain checks are Node scripts:

```
cd web
npm run validate:theory
npm run validate:fretboard
npm run validate:flashcards
npm run validate:rhythm
npm run validate:funk
npm run validate:ear
npm run validate:triads
npm run validate:arpeggios
npm run lint
npm run build
```

UI changes also need a browser check of the affected routes.

## Known structural debt

- Formula parsing still lives in `fretboard-module/theory.ts`; only pitch primitives moved to `web/src/theory/`.
- `ArpeggioModule.tsx` is still large.
- Routes import module internals in a few places instead of only `index.ts`.
- Visual unification waits on `DESIGN.md` approval.

Do not start a rewrite to clean these up unless the current task requires it.
