# Fretwise platform subtasks

Working breakdown of `PLATFORM.md`. This is a roadmap, not a single feature. The current app already covers part of Scale Explorer, Ear Training, and Rhythm. Sequence the work so each new module reuses the shared engines instead of becoming another isolated tool.

Visual restyle stays blocked until `DESIGN.md` is approved. New screens should use current tokens and existing module patterns.

Redesign the existing modules with the project skills before adding new ones. The module-by-module plan is in `EXISTING-MODULES-REDESIGN.md`.

## Already in the app

| Platform item | Current coverage | Gap |
| --- | --- | --- |
| Scale Explorer | `/fretboard` shows major, minor, pentatonic, blues, modes, formulas, CAGED shapes | Positions/connections, characteristic notes, chord compatibility |
| Chord work | `/triads`, `/arpeggios` | Drop 2/3, shells, 9/11/13, voice leading |
| Ear training | `/ear` is pitch, cents, tuning, guitar intonation | Intervals, chords, progressions, scales, dictation |
| Rhythm | `/metronome` has subdivisions, patterns, recognition; `/funk` is groove practice | Polyrhythm, odd meters, reading, picking/strumming |
| Theory | Curriculum lessons for intervals, circle of fifths, diatonic harmony, modes | Interactive Harmony Explorer |

Shared pieces already exist: `web/src/theory/pitch.ts`, `Fretboard.tsx`, the rhythm engine, ear tones, and per-module `unfret-*` stores. Dashboard still reads those stores directly.

These screens also need a skill-based redesign: first-viewport task layout, hearing, and copy that changes what the player should do. See `EXISTING-MODULES-REDESIGN.md`.

---

## Phase 0 — Shared engines

Do this before new modules. New screens should import these, not copy them.

1. **Theory engine.** Move formula parsing, intervals, chords, scales, and harmony out of `fretboard-module/theory.ts` into `web/src/theory/`. Keep fretboard re-exports so current routes stay stable.
2. **Fretboard engine.** Keep one neck. Add only the overlays later modules need: interval pairs, voicing windows, current-chord tones.
3. **Audio engine.** Unify pitched tones (`ear-module/audio/tones.ts`) with the rhythm clock so interval, melody, and backing-track playback share one path.
4. **Exercise object.** Define a reusable exercise: id, module, config, target (reps, BPM, question count), and a launch route. Modules can open it; Practice Studio can store it.
5. **Progress engine.** One reader over existing stores. Dashboard and later Practice Studio should use it instead of importing ear/funk/theory internals. Do not rename `unfret-*` keys.

---

## Phase 1 — Recommended next four

`PLATFORM.md` order: Scale Explorer → Chord Voicing Explorer → Ear Training Studio → Practice Studio.

### 1. Scale Explorer (extend `/fretboard`)

6. Add position view: five boxes plus how they connect up the neck.
7. Mark characteristic notes for each mode (Dorian natural 6, Lydian ♯4, and so on).
8. Show chord compatibility: which diatonic chords the current scale supports.
9. Add a short “how this scale is used” panel, not a second lesson page.
10. Validate known examples: C major positions, D Dorian characteristic note, blues ♭5.

### 2. Chord Voicing Explorer

11. Add chord domain rules: sevenths already exist in arpeggios; add 9/11/13, shells, Drop 2, Drop 3.
12. Generate voicings by string set, inversion, and fret window, reusing triad/arpeggio neck logic.
13. Draw voicings on the shared neck, with bass and voice-leading from the previous chord.
14. Add a small progression strip: pick two chords and show nearest voicings.
15. Route, nav, dashboard link, `validate:voicings`.

### 3. Ear Training Studio (extend `/ear`, keep pitch drills)

16. Interval recognition: hear two notes, name the interval. Reuse tone playback and stats.
17. Chord-quality recognition: major, minor, diminished, augmented, then sevenths.
18. Scale identification and short progression recognition (I–IV–V, ii–V–I).
19. Melodic dictation and rhythm dictation as later panels in the same studio.
20. Difficulty ladder and accuracy history, using the existing ear stats model.
21. Singing intervals can wait until mic pitch detection is reused from the current ear module.
22. `validate:ear` coverage for interval/chord answer keys.

### 4. Practice Studio

23. Routine model: ordered exercises, targets, notes, completion.
24. Persist with a new `unfret-*` key; parse from `unknown`.
25. Launch an exercise into its module with saved config (BPM, pattern, question count).
26. Track completion, BPM, and history per routine item.
27. Templates: technique day, ear day, mixed musicianship day.
28. Dashboard: today’s routine and last session, via the progress engine.

---

## Phase 2 — Remaining platform modules

Build these after Phase 1. Each one should teach one skill.

### 5. Interval Explorer

29. Show any interval from a chosen root on the shared neck.
30. Same-string vs cross-string shapes.
31. Hear the interval with the shared audio engine.
32. Link to ear-training interval drills.

### 6. Improvisation Studio

33. Key + progression picker.
34. Highlight current chord tones on the neck.
35. Overlay compatible scales and arpeggios from existing modules.
36. Chord-tone targeting challenges.
37. Needs Backing Track Studio or a simple generated vamp first.

### 7. Rhythm Laboratory

38. Fold funk into a broader rhythm area without deleting funk grooves.
39. Add syncopation, accent maps, odd meters, polyrhythm.
40. Rhythm reading using the existing staff/grid.
41. Strumming and picking pattern drills with BPM targets.

### 8. Song Analysis Studio

42. Manual song form: key, progression, sections.
43. Roman numerals and chord tones from the theory engine.
44. Save personal analyses locally.

### 9. Technique Studio

45. Exercise catalog: picking, legato, skipping, muting, bends.
46. BPM ladder, repetitions, history.
47. Make each drill a Practice Studio exercise object.

### 10. Transcription Studio

48. Generate a short melody, play it, collect a fretboard answer.
49. Compare answer to original, then lengthen phrases and add rhythm.
50. Reuse ear tones, neck, and later Practice Studio targets.

### Later, after the core loop works

51. Harmony Explorer: circle of fifths, Roman numerals, borrowed chords, modulation, progression builder.
52. TAB and Notation Trainer.
53. Backing Track Studio.
54. Composition Workspace, including MIDI/MusicXML export.
55. Musicianship challenges from `MUSICIANSHIP.md`, once improvisation and transcription exist.

---

## Suggested first implementation slice

If the next coding pass starts immediately, redesign the existing modules in `EXISTING-MODULES-REDESIGN.md`, then do **Phase 0 items 1–5** and **Scale Explorer items 6–10**. That completes fretboard theory without adding a new disconnected module. Visual unification still waits for `DESIGN.md` approval.
