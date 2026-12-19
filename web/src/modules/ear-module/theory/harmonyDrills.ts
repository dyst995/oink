export type DrillChoice = { id: string; label: string }

export type HarmonyQuestion = {
  answer: string
  midi: number[]
  together: boolean
  chords?: number[][]
  choices: DrillChoice[]
  prompt: string
}

export const INTERVALS: readonly DrillChoice[] = [
  { id: 'm2', label: 'Minor 2nd' },
  { id: 'M2', label: 'Major 2nd' },
  { id: 'm3', label: 'Minor 3rd' },
  { id: 'M3', label: 'Major 3rd' },
  { id: 'P4', label: 'Perfect 4th' },
  { id: 'TT', label: 'Tritone' },
  { id: 'P5', label: 'Perfect 5th' },
  { id: 'm6', label: 'Minor 6th' },
  { id: 'M6', label: 'Major 6th' },
  { id: 'm7', label: 'Minor 7th' },
  { id: 'M7', label: 'Major 7th' },
  { id: 'P8', label: 'Octave' },
]

const INTERVAL_SEMITONES: Record<string, number> = {
  m2: 1,
  M2: 2,
  m3: 3,
  M3: 4,
  P4: 5,
  TT: 6,
  P5: 7,
  m6: 8,
  M6: 9,
  m7: 10,
  M7: 11,
  P8: 12,
}

export function intervalIdFromSemitones(semitones: number): string {
  const match = Object.entries(INTERVAL_SEMITONES).find(([, value]) => value === ((semitones % 12) + 12) % 12 || (semitones === 12 && value === 12))
  return match?.[0] ?? 'P8'
}

export function intervalSemitones(id: string): number {
  return INTERVAL_SEMITONES[id] ?? 0
}

export const CHORD_QUALITIES: readonly DrillChoice[] = [
  { id: 'major', label: 'Major' },
  { id: 'minor', label: 'Minor' },
  { id: 'diminished', label: 'Diminished' },
  { id: 'augmented', label: 'Augmented' },
  { id: 'major7', label: 'Major 7' },
  { id: 'dominant7', label: 'Dominant 7' },
  { id: 'minor7', label: 'Minor 7' },
]

const CHORD_TONES: Record<string, number[]> = {
  major: [0, 4, 7],
  minor: [0, 3, 7],
  diminished: [0, 3, 6],
  augmented: [0, 4, 8],
  major7: [0, 4, 7, 11],
  dominant7: [0, 4, 7, 10],
  minor7: [0, 3, 7, 10],
}

export function chordMidi(rootMidi: number, qualityId: string): number[] {
  return (CHORD_TONES[qualityId] ?? CHORD_TONES.major).map((offset) => rootMidi + offset)
}

export const SCALES: readonly DrillChoice[] = [
  { id: 'major', label: 'Major' },
  { id: 'natural-minor', label: 'Natural minor' },
  { id: 'dorian', label: 'Dorian' },
  { id: 'mixolydian', label: 'Mixolydian' },
  { id: 'minor-pentatonic', label: 'Minor pentatonic' },
  { id: 'blues', label: 'Blues' },
]

const SCALE_TONES: Record<string, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11, 12],
  'natural-minor': [0, 2, 3, 5, 7, 8, 10, 12],
  dorian: [0, 2, 3, 5, 7, 9, 10, 12],
  mixolydian: [0, 2, 4, 5, 7, 9, 10, 12],
  'minor-pentatonic': [0, 3, 5, 7, 10, 12],
  blues: [0, 3, 5, 6, 7, 10, 12],
}

export function scaleMidi(rootMidi: number, scaleId: string): number[] {
  return (SCALE_TONES[scaleId] ?? SCALE_TONES.major).map((offset) => rootMidi + offset)
}

export const PROGRESSIONS: readonly DrillChoice[] = [
  { id: 'I-IV-V', label: 'I–IV–V' },
  { id: 'ii-V-I', label: 'ii–V–I' },
  { id: 'I-V-vi-IV', label: 'I–V–vi–IV' },
  { id: 'i-iv-v', label: 'i–iv–v' },
]

const PROGRESSION_CHORDS: Record<string, number[][]> = {
  'I-IV-V': [
    [0, 4, 7],
    [5, 9, 12],
    [7, 11, 14],
  ],
  'ii-V-I': [
    [2, 5, 9],
    [7, 11, 14],
    [0, 4, 7],
  ],
  'I-V-vi-IV': [
    [0, 4, 7],
    [7, 11, 14],
    [9, 12, 16],
    [5, 9, 12],
  ],
  'i-iv-v': [
    [0, 3, 7],
    [5, 8, 12],
    [7, 10, 14],
  ],
}

export function progressionChords(rootMidi: number, id: string): number[][] {
  return (PROGRESSION_CHORDS[id] ?? PROGRESSION_CHORDS['I-IV-V']).map((chord) => chord.map((offset) => rootMidi + offset))
}

export function progressionMidi(rootMidi: number, id: string): number[] {
  return progressionChords(rootMidi, id).flat()
}

function pick<T>(items: readonly T[], random: () => number): T {
  return items[Math.floor(random() * items.length)] ?? items[0]
}

export function makeIntervalQuestion(random: () => number = Math.random, rootMidi = 60): HarmonyQuestion {
  const interval = pick(INTERVALS, random)
  const start = rootMidi + Math.floor(random() * 5)
  return {
    answer: interval.id,
    midi: [start, start + intervalSemitones(interval.id)],
    together: false,
    choices: [...INTERVALS],
    prompt: 'Name the interval.',
  }
}

export function makeChordQuestion(random: () => number = Math.random, rootMidi = 60, sevenths = false): HarmonyQuestion {
  const pool = sevenths ? CHORD_QUALITIES : CHORD_QUALITIES.filter((item) => !item.id.endsWith('7'))
  const quality = pick(pool, random)
  return {
    answer: quality.id,
    midi: chordMidi(rootMidi, quality.id),
    together: true,
    choices: [...pool],
    prompt: 'Name the chord quality.',
  }
}

export function makeScaleQuestion(random: () => number = Math.random, rootMidi = 60): HarmonyQuestion {
  const scale = pick(SCALES, random)
  return {
    answer: scale.id,
    midi: scaleMidi(rootMidi, scale.id),
    together: false,
    choices: [...SCALES],
    prompt: 'Name the scale.',
  }
}

export function makeProgressionQuestion(random: () => number = Math.random, rootMidi = 60): HarmonyQuestion {
  const progression = pick(PROGRESSIONS, random)
  return {
    answer: progression.id,
    midi: progressionMidi(rootMidi, progression.id),
    chords: progressionChords(rootMidi, progression.id),
    together: true,
    choices: [...PROGRESSIONS],
    prompt: 'Name the progression.',
  }
}

const MAJOR_DEGREE_SEMITONES = [0, 2, 4, 5, 7, 9, 11, 12] as const

export function makeDictationQuestion(random: () => number = Math.random, rootMidi = 60, length = 4): HarmonyQuestion {
  const degrees = Array.from({ length }, () => 1 + Math.floor(random() * 8))
  const midi = degrees.map((degree) => rootMidi + (MAJOR_DEGREE_SEMITONES[degree - 1] ?? 0))
  const answer = degrees.join('-')
  const choices = [answer]
  let guard = 0
  while (choices.length < 4 && guard < 64) {
    guard += 1
    const candidate = Array.from({ length }, () => String(1 + Math.floor(random() * 8))).join('-')
    if (!choices.includes(candidate)) choices.push(candidate)
  }
  let offset = 1
  while (choices.length < 4) {
    const candidate = Array.from({ length }, (_, index) => String(((offset + index) % 8) + 1)).join('-')
    if (!choices.includes(candidate)) choices.push(candidate)
    offset += 1
  }
  return {
    answer,
    midi,
    together: false,
    choices: choices.map((id) => ({ id, label: id.split('-').join(' ') })),
    prompt: 'Which scale degrees did you hear?',
  }
}
