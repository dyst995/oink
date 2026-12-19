# Redesign existing modules

Skill-based redesign plan for the modules already in the app. Source table: `PLATFORM-SUBTASKS.md` “Already in the app”.

Visual restyle still waits for `DESIGN.md` approval. Until then, keep current tokens, current module CSS, and current routes. Musical rules stay in TypeScript. Do not rename `unfret-*` keys.

## Skills to use

| Skill | Use on this work |
| --- | --- |
| `better-design` | Layout, hierarchy, copy, first viewport, shared controls. Mode: focused improvement until `DESIGN.md` is approved; then visual unification. |
| `music-theory` | Connect each tool to hearing and playing: characteristic notes, chord function, voice leading, meter, and application. |
| `vercel-react-best-practices` | Vite client rules only. Derive state in render. Keep musical work out of JSX. Skip Next.js server rules. |
| `vercel-composition-patterns` | Split large screens. Avoid new boolean flags on `Fretboard.tsx` and `ArpeggioModule.tsx`. |
| `web-design-guidelines` | Review after each module: labels, focus, keyboard, live regions, sticky header not covering controls. |

## Shared rules for every existing module

1. Start the page on the task: controls, then the musical surface.
2. Put the leading surface in the first desktop viewport at 1280×800: neck, beat display, groove grid, or ear question.
3. Keep one shared neck (`Fretboard.tsx`) and one note-color language after approval.
4. Remove helper copy that restates a heading or control. Keep coaching that changes what the player should do.
5. Hear the current material: scale, triad, arpeggio, interval, or groove.
6. Link each tool to a matching theory lesson and, later, to Practice Studio.
7. Check 390×844, 768×1024, 1280×800, 1440×900, and 150% text.

## Dashboard `/`

**Job:** resume the last lesson and start today’s practice.

Current issues: card grid, tracked uppercase headings, progress reads theory/ear/funk stores directly.

Subtasks:

1. Lead with Continue learning and Quick practice. Keep real progress only.
2. After Phase 0, read progress through the shared progress engine.
3. After `DESIGN.md` approval: sentence-case headings, one surface language, no invented stats.

## Theory `/theory`

**Job:** read a lesson, then apply it on the neck or in a drill.

Current issues: unit kicker is tracked uppercase; prerequisites and next appear twice; lesson text is strong, tool links are weak.

Subtasks:

1. Show prerequisites and next once.
2. From each lesson, open the matching tool with the lesson’s key or pattern when that mapping exists (intervals → fretboard, triads → `/triads`, meter → metronome).
3. Keep lesson prose. Tool chrome stays short.
4. After approval: Fraunces stays on lesson titles only.

## Scale Explorer `/fretboard`

**Job:** see a scale on the neck, hear it, and know how it is used.

Current coverage: major, minor, pentatonic, blues, modes, formulas, CAGED shapes, thirds, practice trainer.

Current issues: metronome and pattern picker push the neck below the first viewport; thirds hint restates the control; theory inspector lists notes and intervals, and does not mark characteristic notes or compatible chords.

Subtasks:

1. Compact the top: Explore/Practice, root, pattern. Move display toggles under the neck or into a disclosure.
2. Keep the compact metronome available without owning the first screen.
3. Position view: five boxes and the frets that connect them.
4. Mark each mode’s characteristic note (Dorian natural 6, Phrygian ♭2, Lydian ♯4, Mixolydian ♭7).
5. Show diatonic chord compatibility for the current scale.
6. Add a short use line: where the scale is played, which chord tones to target.
7. Hear the scale from the root, ascending and descending.
8. Remove the thirds hint if the button label already says what it does.
9. Validate C major positions, D Dorian’s B natural, blues ♭5.

## Triads `/triads`

**Job:** find triad shapes by root, quality, and string set, then play inversions.

Current issues: separate note colors from the fretboard; inversion cards nest; whole-neck legend uses middle dots.

Subtasks:

1. Keep the shared neck and current triad rules.
2. After approval, use the fretboard note-color roles.
3. Flatten inversion cards to one surface per shape.
4. Hear the selected triad and each inversion.
5. Show voice leading into a second triad: common tones stay, other voices move by step.
6. Link to the triad theory lessons.

## Arpeggios `/arpeggios`

**Job:** see chord tones, inversions, and practice patterns, then train recognition.

Current coverage: triads and sevenths, tunings, fret window, string sets, CAGED positions, practice patterns, training. Lesson copy already covers character, harmony, and melody.

Current issues: eight controls sit above the neck; `ArpeggioModule.tsx` is still large; pattern notes narrate the view.

Subtasks:

1. Split explorer, inversions, practice, and training into their own view components. Keep domain files as they are.
2. Put root, quality, and position first. Put tuning, fret window, strings, and labels in a second group.
3. Keep the existing lesson text. Cut pattern notes that only describe the current view.
4. Hear the arpeggio and the current inversion.
5. Show the characteristic tone: third for quality, seventh for seventh-chord color.
6. Prepare the same neck path for later Drop 2, shells, and extensions. Do not add those qualities in this pass unless Chord Voicing Explorer starts.

## Ear training `/ear`

**Job:** hear a pitch difference and answer.

Current coverage: higher/lower, same/different, sharp/flat, beats, match, memory, relative tuning, out of tune, real guitar, stats.

Current issues: ten tabs wrap at 1280px; the question sits under settings; interval, chord, and scale hearing are not here yet.

Subtasks:

1. Group exercises: Pitch, Tuning, Guitar, Statistics. Keep every current drill.
2. Put Play and the answer buttons in the first viewport.
3. Keep adaptive level, replay, and `unfret.ear`.
4. After the pitch studio is stable, add interval recognition as the first new hearing skill (`PLATFORM-SUBTASKS.md` items 16–22).
5. Connect interval drills to the fretboard interval view once Interval Explorer exists.

## Metronome `/metronome`

**Job:** set a pulse and start.

Current coverage: metronome, subdivisions, patterns, recognition, meter, gaps, tempo maps.

Current issues: Start sits below the BPM block; BPM help restates the meter; nested panels.

Subtasks:

1. Put Start next to BPM in the first viewport.
2. Keep meter, sequence, sound, and calibration available below or in disclosures.
3. Remove the BPM sentence if the meter control already names the beat unit.
4. Keep keyboard shortcuts and `unfret.rhythm`.
5. Later Rhythm Laboratory work (odd meter grouping, polyrhythm, reading) extends this module. Do not delete current trainers.

## Funk `/funk`

**Job:** choose a groove, hear it, and play along.

Current issues: Play is below the fold; stage kicker is tracked uppercase; coaching, summary, tab, and notes repeat the same instruction; library and tools compete with the grid.

Subtasks:

1. Put the grid and Play in the first viewport.
2. Keep one coaching line that changes what the player should do. Drop repeats of the same instruction.
3. Keep library, generator, save/import, and mastery. Move generator and export below practice.
4. Keep `unfret.funk` and current grooves.
5. Later Rhythm Laboratory can sit beside funk. Funk stays a groove curriculum.

## Order

Do this before new platform modules, after `DESIGN.md` approval for visual work. Musical additions on `/fretboard` can start with current tokens.

1. Shared first-viewport and copy pass on `/fretboard`, `/metronome`, `/funk`, `/ear`.
2. Scale Explorer musical completion (positions, characteristic notes, chords, hearing).
3. Triads and arpeggios: hearing, voice leading, file split.
4. Theory lesson links into tools.
5. Dashboard progress reader, once the progress engine exists.
6. Visual unification from approved `DESIGN.md`.

## Checks

For each module: `npx tsc -b`, `npm run lint`, the module `validate:*` script, and a browser pass of the primary task at the sizes above.
