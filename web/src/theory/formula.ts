import {
  LETTER_PITCH,
  LETTERS,
  accidentalGlyph,
  mod7,
  mod12,
  type ParsedKey,
} from './pitch.ts'

export {
  GUITAR_STRINGS,
  LETTER_PITCH,
  LETTERS,
  OPEN_MIDI,
  accidentalGlyph,
  guitarString,
  midiAt,
  mod12,
  mod7,
  parseKey,
  pitchClassAt,
  spellFromRoot,
  type GuitarString,
  type ParsedKey,
} from './pitch.ts'

/** Semitones above the root for an unaltered scale degree (1–13). */
const MAJOR_SEMITONES: Record<number, number> = {
  1: 0,
  2: 2,
  3: 4,
  4: 5,
  5: 7,
  6: 9,
  7: 11,
  8: 12,
  9: 14,
  10: 16,
  11: 17,
  12: 19,
  13: 21,
}

type Spelling = {
  degree: number
  label: string
}

const SHARP_SPELLING: Spelling[] = [
  { degree: 1, label: '1' },
  { degree: 2, label: '♭2' },
  { degree: 2, label: '2' },
  { degree: 3, label: '♭3' },
  { degree: 3, label: '3' },
  { degree: 4, label: '4' },
  { degree: 4, label: '♯4' },
  { degree: 5, label: '5' },
  { degree: 6, label: '♭6' },
  { degree: 6, label: '6' },
  { degree: 7, label: '♭7' },
  { degree: 7, label: '7' },
]

const FLAT_SPELLING: Spelling[] = [
  { degree: 1, label: '1' },
  { degree: 2, label: '♭2' },
  { degree: 2, label: '2' },
  { degree: 3, label: '♭3' },
  { degree: 3, label: '3' },
  { degree: 4, label: '4' },
  { degree: 5, label: '♭5' },
  { degree: 5, label: '5' },
  { degree: 6, label: '♭6' },
  { degree: 6, label: '6' },
  { degree: 7, label: '♭7' },
  { degree: 7, label: '7' },
]

const INTERVAL_NAMES = [
  'Perfect unison',
  'Minor second',
  'Major second',
  'Minor third',
  'Major third',
  'Perfect fourth',
  'Tritone',
  'Perfect fifth',
  'Minor sixth',
  'Major sixth',
  'Minor seventh',
  'Major seventh',
] as const

const INTERVAL_SHORT = [
  'P1',
  'm2',
  'M2',
  'm3',
  'M3',
  'P4',
  'TT',
  'P5',
  'm6',
  'M6',
  'm7',
  'M7',
] as const

export type FormulaKind = 'degrees' | 'steps' | 'offsets'

export type ToneRole = 'root' | 'third' | 'fifth' | 'seventh' | 'other'

export type FormulaTone = {
  degreeLabel: string
  /** Interval size in semitones, wrapped into one octave. */
  semitones: number
  pitchClass: number
  name: string
  isRoot: boolean
  role: ToneRole
  intervalName: string
  intervalShort: string
}

export type ParsedFormula = {
  kind: FormulaKind
  tones: FormulaTone[]
}

export type PatternCategory =
  | 'scales'
  | 'pentatonics'
  | 'modes'
  | 'triads'
  | 'sevenths'
  | 'custom'

export type FormulaPreset = {
  id: string
  label: string
  formula: string
  category: PatternCategory
  kind?: FormulaKind
}

export const KEY_OPTIONS = [
  'C',
  'C#',
  'Db',
  'D',
  'Eb',
  'E',
  'F',
  'F#',
  'Gb',
  'G',
  'Ab',
  'A',
  'Bb',
  'B',
] as const

export const PATTERN_CATEGORIES: { id: PatternCategory; label: string }[] = [
  { id: 'scales', label: 'Scales' },
  { id: 'pentatonics', label: 'Pentatonics & blues' },
  { id: 'modes', label: 'Modes' },
  { id: 'triads', label: 'Triads' },
  { id: 'sevenths', label: 'Seventh chords' },
  { id: 'custom', label: 'Custom formulas' },
]

export const FORMULA_PRESETS: readonly FormulaPreset[] = [
  { id: 'major', label: 'Major', formula: '1 2 3 4 5 6 7', category: 'scales' },
  {
    id: 'natural-minor',
    label: 'Natural minor',
    formula: '1 2 b3 4 5 b6 b7',
    category: 'scales',
  },
  {
    id: 'harmonic-minor',
    label: 'Harmonic minor',
    formula: '1 2 b3 4 5 b6 7',
    category: 'scales',
  },
  {
    id: 'melodic-minor',
    label: 'Melodic minor',
    formula: '1 2 b3 4 5 6 7',
    category: 'scales',
  },
  {
    id: 'major-pentatonic',
    label: 'Major pentatonic',
    formula: '1 2 3 5 6',
    category: 'pentatonics',
  },
  {
    id: 'minor-pentatonic',
    label: 'Minor pentatonic',
    formula: '1 b3 4 5 b7',
    category: 'pentatonics',
  },
  {
    id: 'blues',
    label: 'Blues',
    formula: '1 b3 4 b5 5 b7',
    category: 'pentatonics',
  },
  { id: 'ionian', label: 'Ionian', formula: '1 2 3 4 5 6 7', category: 'modes' },
  { id: 'dorian', label: 'Dorian', formula: '1 2 b3 4 5 6 b7', category: 'modes' },
  { id: 'phrygian', label: 'Phrygian', formula: '1 b2 b3 4 5 b6 b7', category: 'modes' },
  { id: 'lydian', label: 'Lydian', formula: '1 2 3 #4 5 6 7', category: 'modes' },
  {
    id: 'mixolydian',
    label: 'Mixolydian',
    formula: '1 2 3 4 5 6 b7',
    category: 'modes',
  },
  { id: 'aeolian', label: 'Aeolian', formula: '1 2 b3 4 5 b6 b7', category: 'modes' },
  { id: 'locrian', label: 'Locrian', formula: '1 b2 b3 4 b5 b6 b7', category: 'modes' },
  { id: 'major-triad', label: 'Major triad', formula: '1 3 5', category: 'triads' },
  { id: 'minor-triad', label: 'Minor triad', formula: '1 b3 5', category: 'triads' },
  { id: 'diminished-triad', label: 'Diminished triad', formula: '1 b3 b5', category: 'triads' },
  { id: 'augmented-triad', label: 'Augmented triad', formula: '1 3 #5', category: 'triads' },
  { id: 'major-7', label: 'Major 7', formula: '1 3 5 7', category: 'sevenths' },
  { id: 'dominant-7', label: 'Dominant 7', formula: '1 3 5 b7', category: 'sevenths' },
  { id: 'minor-7', label: 'Minor 7', formula: '1 b3 5 b7', category: 'sevenths' },
  { id: 'half-diminished-7', label: 'Half-diminished 7', formula: '1 b3 b5 b7', category: 'sevenths' },
  { id: 'diminished-7', label: 'Diminished 7', formula: '1 b3 b5 bb7', category: 'sevenths' },
  {
    id: 'major-steps',
    label: 'Major steps',
    formula: '2-2-1-2-2-2-1',
    category: 'custom',
    kind: 'steps',
  },
] as const

/** Frets shown on the explorer neck (0 = open). Extended past 12 so wrapping shapes stay continuous. */
export const FRET_COUNT = 15

const SINGLE_INLAY_FRETS = [3, 5, 7, 9, 15, 17, 19, 21] as const

export const INLAY_FRETS = {
  single: SINGLE_INLAY_FRETS,
  double: 12,
} as const

const DEGREE_INTERVAL_NUMBER: Record<number, number> = {
  1: 1,
  2: 2,
  3: 3,
  4: 4,
  5: 5,
  6: 6,
  7: 7,
  8: 8,
  9: 9,
  10: 10,
  11: 11,
  12: 12,
  13: 13,
}

const PERFECT_DEGREES = new Set([1, 4, 5, 8, 11, 12])

export function intervalName(semitones: number): string {
  if (semitones === 12) return 'Perfect octave'
  return INTERVAL_NAMES[mod12(semitones)]
}

export function intervalShort(semitones: number): string {
  if (semitones === 12) return 'P8'
  return INTERVAL_SHORT[mod12(semitones)]
}

function parseDegreeLabel(degreeLabel: string): { degree: number; alter: number } | null {
  const normalized = degreeLabel.replace(/♯/g, '#').replace(/♭/g, 'b').replace(/𝄫/g, 'bb')
  const match = normalized.match(/^(bb|##|b|#)?(1[0-3]|[1-9])$/)
  if (!match) return null
  const accidental = match[1] ?? ''
  const alter = accidental === 'bb' ? -2 : accidental === 'b' ? -1 : accidental === '#' ? 1 : accidental === '##' ? 2 : 0
  return { degree: Number(match[2]), alter }
}

function qualityName(degree: number, alter: number): { name: string; short: string } {
  const number = DEGREE_INTERVAL_NUMBER[degree] ?? degree
  const perfect = PERFECT_DEGREES.has(degree)
  if (perfect) {
    if (alter === 0) return { name: `Perfect ${ordinal(number)}`, short: `P${number}` }
    if (alter === 1) return { name: `Augmented ${ordinal(number)}`, short: `A${number}` }
    if (alter === 2) return { name: `Doubly augmented ${ordinal(number)}`, short: `AA${number}` }
    if (alter === -1) return { name: `Diminished ${ordinal(number)}`, short: `d${number}` }
    return { name: `Doubly diminished ${ordinal(number)}`, short: `dd${number}` }
  }
  if (alter === 0) return { name: `Major ${ordinal(number)}`, short: `M${number}` }
  if (alter === -1) return { name: `Minor ${ordinal(number)}`, short: `m${number}` }
  if (alter === -2) return { name: `Diminished ${ordinal(number)}`, short: `d${number}` }
  if (alter === 1) return { name: `Augmented ${ordinal(number)}`, short: `A${number}` }
  return { name: `Doubly augmented ${ordinal(number)}`, short: `AA${number}` }
}

function ordinal(value: number): string {
  if (value === 1) return 'unison'
  if (value === 2) return 'second'
  if (value === 3) return 'third'
  if (value === 4) return 'fourth'
  if (value === 5) return 'fifth'
  if (value === 6) return 'sixth'
  if (value === 7) return 'seventh'
  if (value === 8) return 'octave'
  if (value === 9) return 'ninth'
  if (value === 10) return 'tenth'
  if (value === 11) return 'eleventh'
  if (value === 12) return 'twelfth'
  if (value === 13) return 'thirteenth'
  return `${value}`
}

export function intervalNameFromDegree(degreeLabel: string, semitones: number): string {
  const parsed = parseDegreeLabel(degreeLabel)
  if (!parsed) return intervalName(semitones)
  return qualityName(parsed.degree, parsed.alter).name
}

export function intervalShortFromDegree(degreeLabel: string, semitones: number): string {
  const parsed = parseDegreeLabel(degreeLabel)
  if (!parsed) return intervalShort(semitones)
  return qualityName(parsed.degree, parsed.alter).short
}

export function toneRole(degreeLabel: string, isRoot: boolean): ToneRole {
  if (isRoot) return 'root'
  const normalized = degreeLabel.replace(/♯/g, '#').replace(/♭/g, 'b')
  if (/^(bb|##|b|#)?3$/.test(normalized)) return 'third'
  if (/^(bb|##|b|#)?5$/.test(normalized)) return 'fifth'
  if (/^(bb|##|b|#)?7$/.test(normalized)) return 'seventh'
  return 'other'
}

export function normalizeFormula(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/♭/g, 'b')
    .replace(/♯/g, '#')
    .replace(/[–—−]/g, '-')
    .replace(/\s*-\s*/g, '-')
    .replace(/,/g, ' ')
    .replace(/\s+/g, ' ')
}

function tokenizeFormula(input: string): string[] {
  return normalizeFormula(input)
    .split(/[\s]+/)
    .flatMap((chunk) => chunk.split('-'))
    .map((token) => token.trim())
    .filter(Boolean)
}

function prefersFlats(root: ParsedKey): boolean {
  return root.accidental < 0 || (root.letter === 'F' && root.accidental === 0)
}

function spell(root: ParsedKey, degree: number, semitones: number): string {
  const letterIndex = mod7(root.letterIndex + ((degree - 1) % 7))
  const letter = LETTERS[letterIndex]
  let diff = mod12(root.pitchClass + semitones) - LETTER_PITCH[letterIndex]
  if (diff > 6) diff -= 12
  if (diff < -6) diff += 12
  return letter + accidentalGlyph(diff)
}

function enrichTone(tone: Omit<FormulaTone, 'role' | 'intervalName' | 'intervalShort'>): FormulaTone {
  return {
    ...tone,
    role: toneRole(tone.degreeLabel, tone.isRoot),
    intervalName: intervalNameFromDegree(tone.degreeLabel, tone.semitones),
    intervalShort: intervalShortFromDegree(tone.degreeLabel, tone.semitones),
  }
}

function toneFromDegree(
  root: ParsedKey,
  degree: number,
  alter: number,
  degreeLabel: string,
): FormulaTone {
  const raw = MAJOR_SEMITONES[degree] + alter
  const octave = degree === 8 && alter === 0
  return enrichTone({
    degreeLabel,
    semitones: octave ? 12 : mod12(raw),
    pitchClass: mod12(root.pitchClass + raw),
    name: spell(root, degree, raw),
    isRoot: alter === 0 && degree === 1,
  })
}

function toneFromSemitone(root: ParsedKey, semitones: number): FormulaTone {
  const wrapped = mod12(semitones)
  const spec = (prefersFlats(root) ? FLAT_SPELLING : SHARP_SPELLING)[wrapped]
  return enrichTone({
    degreeLabel: spec.label,
    semitones: wrapped,
    pitchClass: mod12(root.pitchClass + wrapped),
    name: spell(root, spec.degree, wrapped),
    isRoot: wrapped === 0,
  })
}

function parseDegreeToken(token: string): { degree: number; alter: number; label: string } {
  if (token === 'r') {
    return { degree: 1, alter: 0, label: '1' }
  }

  const match = token.match(/^(bb|##|b|#)?(1[0-3]|[1-9])(bb|##|b|#)?$/)
  if (!match || (match[1] && match[3])) {
    throw new Error(
      `Can't read “${token}”. Use degrees like 1, b3, #4, or steps like 2-2-1-2-2-2-1.`,
    )
  }

  const accidentalToken = match[1] ?? match[3] ?? ''
  const degree = Number(match[2])
  const alter =
    accidentalToken === 'bb'
      ? -2
      : accidentalToken === 'b'
        ? -1
        : accidentalToken === '#'
          ? 1
          : accidentalToken === '##'
            ? 2
            : 0
  const label = `${accidentalGlyph(alter)}${degree}`
  return { degree, alter, label }
}

function parseDegrees(tokens: string[], root: ParsedKey): FormulaTone[] {
  return tokens.map((token) => {
    const parsed = parseDegreeToken(token)
    return toneFromDegree(root, parsed.degree, parsed.alter, parsed.label)
  })
}

function parseSteps(steps: number[], root: ParsedKey): FormulaTone[] {
  if (steps.some((step) => !Number.isInteger(step) || step < 1 || step > 12)) {
    throw new Error('Steps must be whole numbers from 1 to 12 (for example 2 2 1 2 2 2 1).')
  }
  const tones = [toneFromSemitone(root, 0)]
  let cursor = 0
  for (const step of steps) {
    cursor += step
    tones.push(toneFromSemitone(root, cursor))
  }
  return tones
}

function parseOffsets(offsets: number[], root: ParsedKey): FormulaTone[] {
  if (offsets.some((offset) => !Number.isInteger(offset) || offset < 0 || offset > 24)) {
    throw new Error('Offsets must be whole numbers from 0 upward (for example 0 2 4 5 7 9 11).')
  }
  return offsets.map((offset) => toneFromSemitone(root, offset))
}

function dedupe(tones: FormulaTone[]): FormulaTone[] {
  const seen = new Set<string>()
  const unique: FormulaTone[] = []
  for (const tone of tones) {
    const key = tone.semitones === 12 ? `octave-${tone.pitchClass}` : `pc-${tone.pitchClass}`
    if (seen.has(key)) continue
    seen.add(key)
    unique.push(tone)
  }
  if (unique.length === 0) {
    throw new Error('That formula does not include any notes.')
  }
  return unique
}

function isStrictlyIncreasing(values: number[]): boolean {
  return values.every((value, index) => index === 0 || value > values[index - 1])
}

function classify(input: string, tokens: string[]): FormulaKind {
  const allIntegers = tokens.every((token) => /^\d+$/.test(token))
  if (!allIntegers) return 'degrees'

  const values = tokens.map(Number)
  if (values.some((value) => value === 0)) return 'offsets'
  if (values.length === 1) return 'degrees'
  if (values[0] === 1 && isStrictlyIncreasing(values)) return 'degrees'
  if (values.every((value) => value >= 1 && value <= 4)) return 'steps'
  if (input.includes('-') && values.every((value) => value >= 1 && value <= 12)) return 'steps'
  return 'degrees'
}

function parseByKind(tokens: string[], root: ParsedKey, kind: FormulaKind): FormulaTone[] {
  if (kind === 'offsets') {
    if (!tokens.every((token) => /^\d+$/.test(token))) {
      throw new Error('Semitone offsets must be numbers such as 0 2 4 5 7 9 11.')
    }
    return parseOffsets(tokens.map(Number), root)
  }
  if (kind === 'steps') {
    if (!tokens.every((token) => /^\d+$/.test(token))) {
      throw new Error('Step intervals must be numbers such as 2 2 1 2 2 2 1.')
    }
    return parseSteps(tokens.map(Number), root)
  }
  return parseDegrees(tokens, root)
}

export function parseFormula(input: string, root: ParsedKey, kind?: FormulaKind): ParsedFormula {
  const tokens = tokenizeFormula(input)
  if (tokens.length === 0) {
    throw new Error('Enter an interval formula.')
  }

  const resolvedKind = kind ?? classify(normalizeFormula(input), tokens)
  return { kind: resolvedKind, tones: dedupe(parseByKind(tokens, root, resolvedKind)) }
}

export function formulaKindLabel(kind: FormulaKind): string {
  if (kind === 'steps') return 'step intervals'
  if (kind === 'offsets') return 'semitone offsets'
  return 'scale degrees'
}

export function formulaKindHint(kind: FormulaKind): string {
  if (kind === 'steps') return 'Example: 2 2 1 2 2 2 1'
  if (kind === 'offsets') return 'Example: 0 2 4 5 7 9 11'
  return 'Example: 1 2 b3 4 5 b6 b7'
}

export function findPresetByFormula(formula: string): FormulaPreset | undefined {
  const normalized = normalizeFormula(formula)
  return FORMULA_PRESETS.find((preset) => normalizeFormula(preset.formula) === normalized)
}

export function stepsBetweenTones(tones: readonly FormulaTone[]): number[] {
  if (tones.length < 2) return []
  const ordered = [...tones].sort((a, b) => a.semitones - b.semitones)
  const steps: number[] = []
  for (let index = 0; index < ordered.length; index += 1) {
    const current = ordered[index].semitones
    const next = ordered[(index + 1) % ordered.length].semitones
    steps.push(mod12(next - current) || 12)
  }
  return steps
}

export function describePatternQuality(tones: readonly FormulaTone[]): string | null {
  const set = new Set(tones.map((tone) => mod12(tone.semitones)))
  const has = (...values: number[]) => values.every((value) => set.has(value))
  const size = tones.filter((tone) => tone.semitones !== 12).length

  if (size === 4 && has(0, 4, 7, 11)) return 'Major seventh chord'
  if (size === 4 && has(0, 4, 7, 10)) return 'Dominant seventh chord'
  if (size === 4 && has(0, 3, 7, 10)) return 'Minor seventh chord'
  if (size === 4 && has(0, 3, 6, 10)) return 'Half-diminished seventh chord'
  if (size === 4 && has(0, 3, 6, 9)) return 'Diminished seventh chord'
  if (size === 4 && has(0, 3, 7, 11)) return 'Minor-major seventh chord'
  if (size === 3 && has(0, 4, 7)) return 'Major triad'
  if (size === 3 && has(0, 3, 7)) return 'Minor triad'
  if (size === 3 && has(0, 3, 6)) return 'Diminished triad'
  if (size === 3 && has(0, 4, 8)) return 'Augmented triad'
  if (size === 7 && has(0, 2, 4, 5, 7, 9, 11)) return 'Major scale'
  if (size === 7 && has(0, 2, 3, 5, 7, 8, 10)) return 'Natural minor scale'
  if (size === 7 && has(0, 2, 3, 5, 7, 8, 11)) return 'Harmonic minor scale'
  if (size === 7 && has(0, 2, 3, 5, 7, 9, 11)) return 'Melodic minor scale'
  if (size === 7 && has(0, 2, 3, 5, 7, 9, 10)) return 'Dorian mode'
  if (size === 7 && has(0, 1, 3, 5, 7, 8, 10)) return 'Phrygian mode'
  if (size === 7 && has(0, 2, 4, 6, 7, 9, 11)) return 'Lydian mode'
  if (size === 7 && has(0, 2, 4, 5, 7, 9, 10)) return 'Mixolydian mode'
  if (size === 7 && has(0, 1, 3, 5, 6, 8, 10)) return 'Locrian mode'
  if (size === 5 && has(0, 2, 4, 7, 9)) return 'Major pentatonic scale'
  if (size === 5 && has(0, 3, 5, 7, 10)) return 'Minor pentatonic scale'
  if (size === 6 && has(0, 3, 5, 6, 7, 10)) return 'Blues scale'
  return null
}

export function isChordToneDegree(degreeLabel: string): boolean {
  const normalized = degreeLabel.replace(/♯/g, '#').replace(/♭/g, 'b')
  return /^(bb|##|b|#)?(1|3|5|7)$/.test(normalized)
}

export type ThirdsDirection = 'ascending' | 'descending'

/**
 * One exercise pair: two scale notes with one scale degree between them.
 * `step` is the pair's place in the exercise. It is not a scale degree.
 */
export type ThirdPair = {
  id: string
  direction: ThirdsDirection
  step: number
  from: FormulaTone
  to: FormulaTone
}

export type ThirdsPairs = {
  ascending: ThirdPair[]
  descending: ThirdPair[]
}

/**
 * Every scale note paired with the note two degrees away.
 * Ascending walks up the scale (G–B, A–C, …). Descending walks down from the tonic (G–E, F♯–D, …).
 * The pair list wraps the scale, so the last notes still form a third.
 */
export function scaleThirdPairs(tones: readonly FormulaTone[]): ThirdsPairs {
  const ordered = [...tones].sort((a, b) => a.semitones - b.semitones)
  const count = ordered.length
  if (count < 3) return { ascending: [], descending: [] }

  const ascending: ThirdPair[] = []
  for (let index = 0; index < count; index += 1) {
    ascending.push({
      id: `ascending-${index}`,
      direction: 'ascending',
      step: index + 1,
      from: ordered[index],
      to: ordered[(index + 2) % count],
    })
  }

  const descending: ThirdPair[] = []
  for (let step = 0; step < count; step += 1) {
    const index = (count - step) % count
    descending.push({
      id: `descending-${index}`,
      direction: 'descending',
      step: step + 1,
      from: ordered[index],
      to: ordered[(index - 2 + count) % count],
    })
  }

  return { ascending, descending }
}
