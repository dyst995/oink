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
  theory/          shared pitch, formulas, intervals, and harmony
  audio/           shared pitched playback
  practice/        exercise catalog, progress reader, practice store
  ui/              shared button, tab, field, and panel controls
  modules/         one folder per learning tool
  data/            flashcard JSON
```

## Modules

| Route | Module | Role |
| --- | --- | --- |
| `/` | `pages/IndexPage.tsx` | Dashboard over the shared progress reader |
| `/theory`, `/theory/:topicId` | `theory-module` | Curriculum, lessons, flashcards, memorization |
| `/fretboard` | `fretboard-module` | Scale explorer, shared neck, practice trainer |
| `/triads` | `triad-explorer-module` | Triad shapes and inversions |
| `/arpeggios` | `arpeggio-module` | Arpeggio explorer, inversions, practice, training |
| `/metronome` | `rhythm-module` | Metronome and rhythm trainers |
| `/funk` | `funk-module` | Funk rhythm curriculum and generator |
| `/ear` | `ear-module` | Pitch, guitar, interval, chord, scale, and progression drills |
| `/voicings` | `voicing-module` | Close, shell, Drop 2, and Drop 3 voicings |
| `/practice` | `practice-module` | Routines, targets, and launch into tools |
| `/intervals` | `interval-module` | Interval shapes on the shared neck |
| `/improv` | `improv-module` | Chord-tone targeting over a vamp |
| `/rhythm-lab` | `rhythm-lab-module` | Odd meters, polyrhythm, reading, strumming |
| `/songs` | `song-module` | Manual song form and Roman numerals |
| `/technique` | `technique-module` | Picking, legato, skipping, muting, bends |
| `/transcription` | `transcription-module` | Hear a phrase and answer on the neck |
| `/harmony` | `harmony-module` | Circle of fifths, diatonic chords, borrowed chords |
| `/tab` | `tab-module` | TAB and note-name view of a phrase |
| `/backing` | `backing-module` | Generated chord vamps |
| `/compose` | `compose-module` | Melody sketch with JSON and MusicXML export |
| `/musicianship` | `musicianship-module` | Combined challenges that launch other tools |

Each module keeps UI, CSS, domain files, and usually a `scripts/validate-*.mjs` checker.

## Shared engines

These are the current shared pieces. They are not yet a single extracted package.

**Shared theory.** `web/src/theory/pitch.ts` owns letters, pitch class, key parsing, spelling, and standard guitar strings. `web/src/theory/formula.ts` owns formula parsing. `web/src/theory/harmony.ts` owns chord qualities, diatonic chords, characteristic notes, and the circle of fifths. `fretboard-module/theory.ts` re-exports those engines so current imports stay valid.

**Shared neck.** `fretboard-module/Fretboard.tsx` draws the interactive neck. Arpeggios, triads, voicings, intervals, improvisation, transcription, TAB, and composition reuse it. Overlays already on the board cover interval pairs, voicing windows, visible notes, bass outlines, and current-chord tones.

**Rhythm and audio.** `rhythm-module/theory/` and `rhythm-module/audio/engine.ts` own tempo, schedule, and the metronome transport. Funk and ear training use that engine. Pitched playback for scales, chords, and drills goes through `web/src/audio/play.ts`, which uses `ear-module/audio/tones.ts` and stops the metronome first. `web/src/audio/register.ts` keeps scales and chords in a rising register. Hear playback uses an in-tune plucked-string model from `web/src/audio/pluck.ts`; ear drills keep the selected sine, triangle, or guitar tone. Microphone detection stays in the ear module.

**Exercise and progress.** `web/src/practice/exercise.ts` defines launchable exercises. `web/src/practice/progress.ts` reads theory, ear, funk, and practice stores. Dashboard and Practice Studio use that reader.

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
| `unfret.practice` | `practice/storage.ts` |
| `unfret.songs` | `song-module/storage.ts` |
| `unfret.technique` | `technique-module/storage.ts` |
| `unfret.compose` | `compose-module/storage.ts` |
| `unfret.musicianship` | `musicianship-module/storage.ts` |

Loaders parse unknown JSON and fall back to a safe empty store.

## Data flow

1. Route renders a module.
2. Module reads persisted settings if it has them.
3. Domain functions compute notes, shapes, schedules, or questions.
4. UI renders the result and writes progress back to storage.

Dashboard and Practice Studio read progress through `web/src/practice/progress.ts`.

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
npm run validate:play
npm run validate:triads
npm run validate:arpeggios
npm run validate:scales
npm run validate:voicings
npm run validate:practice
npm run validate:intervals
npm run validate:harmony
npm run validate:interval-explorer
npm run validate:improv
npm run validate:rhythm-lab
npm run validate:songs
npm run validate:technique
npm run validate:transcription
npm run validate:tab
npm run validate:backing
npm run validate:compose
npm run validate:musicianship
npm run lint
npm run build
```

UI changes also need a browser check of the affected routes.

## Known structural debt

- `ArpeggioModule.tsx` still holds explorer state after the training panel moved out.
- Routes import module `index.ts` files.
- Singing interval drills still wait on the existing microphone path.

Do not start a rewrite to clean these up unless the current task requires it.
