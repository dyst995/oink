# Fretwise — Guitar Musicianship and Practice Platform

Working document for the next stage of Fretwise. The site already has a foundation: Fretboard Explorer, Fretboard Practice, Triads, Arpeggios, Metronome, Funk Rhythm, Ear Training, and the Theory Curriculum. The goal is to take Fretwise beyond a collection of guitar-learning tools and turn it into a complete guitar musicianship and practice platform.

The additions below connect theory, technique, hearing, and actual music-making.

## 1. Music theory and fretboard modules

### 1. Scale Explorer

Explore scales across the entire fretboard.

- Major, minor, pentatonic, blues, modes
- Interval formulas
- Scale positions and connections
- Characteristic notes of each mode
- Musical application and chord compatibility

**Priority:** High

### 2. Interval Explorer

- Visualize intervals from any root
- Find intervals across strings
- Compare interval shapes
- Hear interval examples
- Understand their harmonic and melodic applications

Particularly useful for connecting fretboard knowledge with ear training.

### 3. Chord Voicing Explorer

Go beyond basic chord diagrams.

- Drop 2 and Drop 3 voicings
- Shell voicings
- Extended chords (9, 11, 13)
- Inversions and voice leading
- Different string-set combinations
- Practical jazz and funk applications

**Priority:** High

### 4. Harmony Explorer

An interactive harmonic theory workspace.

- Circle of fifths
- Diatonic chords
- Roman numeral analysis
- Secondary dominants
- Borrowed chords
- Modulation
- Chord progression construction

## 2. Musicianship and ear training

This is probably the most important category to develop.

### 5. Ear Training Studio

A comprehensive standalone module.

- Interval recognition
- Singing intervals
- Relative pitch
- Chord quality recognition
- Chord progression recognition
- Scale identification
- Melodic dictation
- Rhythm dictation

Include difficulty progression and accuracy statistics.

**Priority:** Very high

### 6. Musical Transcription Studio

Train the ability to hear music and reproduce it.

- Listen to a generated melody
- Identify its notes
- Reconstruct it on the fretboard
- Compare the answer with the original
- Gradually introduce longer phrases and more complex rhythms

This could become one of Fretwise's most valuable features.

### 7. Improvisation Studio

Practice playing over backing tracks.

- Select a key and progression
- Display current chord tones
- Visualize compatible scales and arpeggios
- Practice targeting chord tones
- Generate improvisation challenges
- Analyze melodic phrasing concepts

## 3. Rhythm and technique

### 8. Rhythm Laboratory

Expand the existing Funk Rhythm module into a more general rhythm-learning environment.

- Subdivision training
- Syncopation
- Accent placement
- Polyrhythms
- Odd time signatures
- Rhythm reading
- Strumming and picking patterns
- Groove recognition

### 9. Technique Studio

A collection of structured technical exercises.

- Alternate picking
- Economy picking
- Legato
- String skipping
- Palm muting
- Left-hand muting
- Fingerstyle
- Bending and vibrato

Include BPM progression, repetitions, and exercise history.

### 10. TAB and Notation Trainer

- Read standard notation
- Read guitar TAB
- Connect notation with fretboard positions
- Rhythm reading
- Sight-reading exercises
- Gradually generated exercises

## 4. Practical musicianship tools

These are less like lessons and more like tools used regularly.

### 11. Song Analysis Studio

Analyze actual songs.

- Chord progression identification
- Key and scale analysis
- Roman numeral analysis
- Arpeggio and chord-tone identification
- Melodic analysis
- Song structure
- Save personal analysis

### 12. Backing Track Studio

- Generate chord progressions
- Select genre and tempo
- Choose instruments
- Loop sections
- Change keys and tempos
- Practice improvisation and rhythm

### 13. Composition Workspace

- Create chord progressions
- Write melodies
- Build riffs
- Save musical ideas
- Experiment with harmonization
- Export MIDI or MusicXML

## 5. Practice Studio

The feature that connects everything. Strongest recommendation.

Create a central Practice Studio that connects all existing modules. Instead of opening separate modules and manually organizing everything, users can build their own practice routines.

Example routine:

| Exercise | Target |
| --- | --- |
| Alternate picking | 5 × 10 repetitions |
| Major 7 arpeggios | 50 repetitions |
| String skipping | 40 repetitions |
| Interval recognition | 20 questions |
| Funk rhythm | 5 patterns |
| Transcription | 3 melodies |

Features:

- Custom routines
- Repetition-based targets
- BPM targets and progression
- Exercise-specific configurations
- Completion tracking
- Historical performance
- Personal notes
- Routine templates

Exercises should be reusable objects that can be launched directly from their respective modules or added to a practice routine.

This could eventually replace manually maintaining practice checklists in Obsidian.

## Recommended development roadmap

Do not implement all 13 immediately. Prioritize them by musical value and by how well they build on the existing infrastructure.

| Priority | Module | Reason |
| --- | --- | --- |
| 1 | Scale Explorer | Completes fretboard theory |
| 2 | Chord Voicing Explorer | Connects triads and arpeggios to harmony |
| 3 | Ear Training Studio | Develops actual listening skills |
| 4 | Practice Studio | Connects all modules |
| 5 | Interval Explorer | Fundamental musicianship |
| 6 | Improvisation Studio | Applies everything musically |
| 7 | Rhythm Laboratory | Develops rhythmic vocabulary |
| 8 | Song Analysis Studio | Connects theory to real music |
| 9 | Technique Studio | Organizes technical development |
| 10 | Transcription Studio | Develops musical hearing |

## Architecture

Do not make Fretwise a collection of disconnected modules. Build a shared musical knowledge system.

**Shared Music Theory Engine**

Notes · Intervals · Chords · Scales · Harmony

**Fretboard Engine**

**Audio Engine**

**Exercise Engine**

**Progress Engine**

**Standalone Learning Modules**

Triads · Arpeggios · Scales · Ear Training · Improvisation · Rhythm · and later modules

**Practice Studio**

Personal routines · Progress · Performance history

This architecture should let new modules be added without rebuilding the same functionality repeatedly.

## What to do next

Prioritize **Scale Explorer → Chord Voicing Explorer → Ear Training Studio → Practice Studio**.

That gives Fretwise four capabilities: understanding the fretboard, understanding harmony, hearing music, and applying knowledge consistently.

Avoid adding dozens of superficial exercises just to increase the module count. Every module should teach a distinct musical skill and explain how that skill translates into actual playing.
