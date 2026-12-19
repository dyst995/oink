import {
  GUITAR_STRINGS,
  KEY_OPTIONS,
  mod12,
  parseFormula,
  parseKey,
  pitchClassAt,
  type FormulaTone,
  type GuitarString,
} from '../fretboard-module/theory.ts'

export { KEY_OPTIONS }

export type ArpeggioQualityId =
  | 'major'
  | 'minor'
  | 'diminished'
  | 'augmented'
  | 'major7'
  | 'dominant7'
  | 'minor7'
  | 'minorMajor7'
  | 'halfDiminished7'
  | 'diminished7'

export type InversionId = 'root' | 'first' | 'second' | 'third'

export type ArpeggioQuality = {
  id: ArpeggioQualityId
  label: string
  symbol: string
  formula: string
  family: 'triad' | 'seventh'
  /** Same structure as another listed quality, shown as an alias rather than a second entry. */
  alias?: string
}

export type TuningId = 'standard' | 'drop-d' | 'half-down' | 'dadgad'

export type TuningString = GuitarString & {
  openMidi: number
}

export type Tuning = {
  id: TuningId
  label: string
  strings: readonly TuningString[]
}

export type NeckHit = {
  stringId: string
  stringNumber: number
  stringLabel: string
  fret: number
  midi: number
  tone: FormulaTone
}

const STANDARD_MIDI: Record<number, number> = { 1: 64, 2: 59, 3: 55, 4: 50, 5: 45, 6: 40 }

function shiftStrings(
  shifts: readonly number[],
  labels?: readonly string[],
): TuningString[] {
  return GUITAR_STRINGS.map((string, index) => {
    const shift = shifts[index] ?? 0
    const openPitchClass = mod12(string.openPitchClass + shift)
    return {
      ...string,
      label: labels?.[index] ?? string.label,
      openPitchClass,
      openMidi: (STANDARD_MIDI[string.number] ?? 40) + shift,
    }
  })
}

export const TUNINGS: readonly Tuning[] = [
  {
    id: 'standard',
    label: 'Standard',
    strings: shiftStrings([0, 0, 0, 0, 0, 0]),
  },
  {
    id: 'drop-d',
    label: 'Drop D',
    strings: shiftStrings([0, 0, 0, 0, 0, -2], ['e', 'B', 'G', 'D', 'A', 'D']),
  },
  {
    id: 'half-down',
    label: 'Half step down',
    strings: shiftStrings([-1, -1, -1, -1, -1, -1], ['e♭', 'B♭', 'G♭', 'D♭', 'A♭', 'E♭']),
  },
  {
    id: 'dadgad',
    label: 'DADGAD',
    strings: shiftStrings([-2, -2, 0, 0, 0, -2], ['D', 'A', 'G', 'D', 'A', 'D']),
  },
]

export const ARPEGGIO_QUALITIES: readonly ArpeggioQuality[] = [
  { id: 'major', label: 'Major', symbol: '', formula: '1 3 5', family: 'triad' },
  { id: 'minor', label: 'Minor', symbol: 'm', formula: '1 b3 5', family: 'triad' },
  { id: 'diminished', label: 'Diminished', symbol: 'dim', formula: '1 b3 b5', family: 'triad' },
  { id: 'augmented', label: 'Augmented', symbol: 'aug', formula: '1 3 #5', family: 'triad' },
  { id: 'major7', label: 'Major 7', symbol: 'maj7', formula: '1 3 5 7', family: 'seventh' },
  { id: 'dominant7', label: 'Dominant 7', symbol: '7', formula: '1 3 5 b7', family: 'seventh' },
  { id: 'minor7', label: 'Minor 7', symbol: 'm7', formula: '1 b3 5 b7', family: 'seventh' },
  { id: 'minorMajor7', label: 'Minor-major 7', symbol: 'mMaj7', formula: '1 b3 5 7', family: 'seventh' },
  {
    id: 'halfDiminished7',
    label: 'Half-diminished 7',
    symbol: 'm7♭5',
    formula: '1 b3 b5 b7',
    family: 'seventh',
    alias: 'Minor 7♭5',
  },
  { id: 'diminished7', label: 'Diminished 7', symbol: 'dim7', formula: '1 b3 b5 bb7', family: 'seventh' },
]

export const INVERSIONS: readonly { id: InversionId; label: string; index: number }[] = [
  { id: 'root', label: 'Root position', index: 0 },
  { id: 'first', label: 'First inversion', index: 1 },
  { id: 'second', label: 'Second inversion', index: 2 },
  { id: 'third', label: 'Third inversion', index: 3 },
]

export function qualityById(id: ArpeggioQualityId): ArpeggioQuality {
  return ARPEGGIO_QUALITIES.find((quality) => quality.id === id) ?? ARPEGGIO_QUALITIES[0]
}

export function tuningById(id: TuningId): Tuning {
  return TUNINGS.find((tuning) => tuning.id === id) ?? TUNINGS[0]
}

export function chordSymbol(root: string, quality: ArpeggioQuality): string {
  return `${parseKey(root).name}${quality.symbol}`
}

export function arpeggioTones(root: string, quality: ArpeggioQuality): FormulaTone[] {
  return parseFormula(quality.formula, parseKey(root), 'degrees').tones
}

export function invertTones(tones: readonly FormulaTone[], inversion: InversionId): FormulaTone[] {
  const index = INVERSIONS.find((item) => item.id === inversion)?.index ?? 0
  const safe = Math.min(index, Math.max(0, tones.length - 1))
  return [...tones.slice(safe), ...tones.slice(0, safe)]
}

export function inversionsFor(quality: ArpeggioQuality) {
  return INVERSIONS.filter((item) => item.index < (quality.family === 'seventh' ? 4 : 3))
}

export function noteKey(stringId: string, fret: number): string {
  return `${stringId}:${fret}`
}

export function hitsForTones(
  tones: readonly FormulaTone[],
  strings: readonly TuningString[],
  fretMin: number,
  fretMax: number,
  stringNumbers?: ReadonlySet<number>,
): NeckHit[] {
  const byPitch = new Map(tones.map((tone) => [tone.pitchClass, tone]))
  const hits: NeckHit[] = []
  for (const string of strings) {
    if (stringNumbers && !stringNumbers.has(string.number)) continue
    for (let fret = fretMin; fret <= fretMax; fret += 1) {
      const tone = byPitch.get(pitchClassAt(string.openPitchClass, fret))
      if (!tone) continue
      hits.push({
        stringId: string.id,
        stringNumber: string.number,
        stringLabel: string.label,
        fret,
        midi: string.openMidi + fret,
        tone,
      })
    }
  }
  return hits.sort((a, b) => a.midi - b.midi || b.stringNumber - a.stringNumber)
}

const SHARP_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const FLAT_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B']

export function transposeRoot(root: string, semitones: number): string {
  const key = parseKey(root)
  const names = root.includes('b') || root.includes('♭') ? FLAT_NAMES : SHARP_NAMES
  return names[mod12(key.pitchClass + semitones)] ?? names[0]
}

export function degreeRoleName(tone: FormulaTone): string {
  if (tone.role === 'root') return 'root'
  if (tone.role === 'third') return 'third'
  if (tone.role === 'fifth') return 'fifth'
  if (tone.role === 'seventh') return 'seventh'
  return tone.degreeLabel
}
