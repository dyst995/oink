import { parseFormula, type FormulaTone } from './formula.ts'
import { parseKey, spellFromRoot, type ParsedKey } from './pitch.ts'

export type ChordQualityId =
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
  | 'major9'
  | 'dominant9'
  | 'minor9'
  | 'dominant11'
  | 'minor11'
  | 'dominant13'
  | 'major13'

export type ChordQuality = {
  id: ChordQualityId
  label: string
  formula: string
  family: 'triad' | 'seventh' | 'extension'
}

export const CHORD_QUALITIES: readonly ChordQuality[] = [
  { id: 'major', label: 'Major', formula: '1 3 5', family: 'triad' },
  { id: 'minor', label: 'Minor', formula: '1 b3 5', family: 'triad' },
  { id: 'diminished', label: 'Diminished', formula: '1 b3 b5', family: 'triad' },
  { id: 'augmented', label: 'Augmented', formula: '1 3 #5', family: 'triad' },
  { id: 'major7', label: 'Major 7', formula: '1 3 5 7', family: 'seventh' },
  { id: 'dominant7', label: 'Dominant 7', formula: '1 3 5 b7', family: 'seventh' },
  { id: 'minor7', label: 'Minor 7', formula: '1 b3 5 b7', family: 'seventh' },
  { id: 'minorMajor7', label: 'Minor-major 7', formula: '1 b3 5 7', family: 'seventh' },
  { id: 'halfDiminished7', label: 'Half-diminished 7', formula: '1 b3 b5 b7', family: 'seventh' },
  { id: 'diminished7', label: 'Diminished 7', formula: '1 b3 b5 bb7', family: 'seventh' },
  { id: 'major9', label: 'Major 9', formula: '1 3 5 7 9', family: 'extension' },
  { id: 'dominant9', label: 'Dominant 9', formula: '1 3 5 b7 9', family: 'extension' },
  { id: 'minor9', label: 'Minor 9', formula: '1 b3 5 b7 9', family: 'extension' },
  { id: 'dominant11', label: 'Dominant 11', formula: '1 3 5 b7 9 11', family: 'extension' },
  { id: 'minor11', label: 'Minor 11', formula: '1 b3 5 b7 9 11', family: 'extension' },
  { id: 'dominant13', label: 'Dominant 13', formula: '1 3 5 b7 9 13', family: 'extension' },
  { id: 'major13', label: 'Major 13', formula: '1 3 5 7 9 13', family: 'extension' },
]

export function qualityById(id: ChordQualityId): ChordQuality {
  return CHORD_QUALITIES.find((item) => item.id === id) ?? CHORD_QUALITIES[0]
}

export function chordTones(root: string, quality: ChordQuality): FormulaTone[] {
  return parseFormula(quality.formula, parseKey(root)).tones
}

export function chordSymbol(root: string, quality: ChordQuality): string {
  const name = parseKey(root).name
  if (quality.id === 'major') return name
  if (quality.id === 'minor') return `${name}m`
  if (quality.id === 'diminished') return `${name}dim`
  if (quality.id === 'augmented') return `${name}aug`
  if (quality.id === 'major7') return `${name}maj7`
  if (quality.id === 'dominant7') return `${name}7`
  if (quality.id === 'minor7') return `${name}m7`
  if (quality.id === 'minorMajor7') return `${name}m(maj7)`
  if (quality.id === 'halfDiminished7') return `${name}m7♭5`
  if (quality.id === 'diminished7') return `${name}dim7`
  if (quality.id === 'major9') return `${name}maj9`
  if (quality.id === 'dominant9') return `${name}9`
  if (quality.id === 'minor9') return `${name}m9`
  if (quality.id === 'dominant11') return `${name}11`
  if (quality.id === 'minor11') return `${name}m11`
  if (quality.id === 'dominant13') return `${name}13`
  return `${name}maj13`
}

const MAJOR_ROMAN = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'] as const
const MAJOR_QUALITIES: ChordQualityId[] = ['major', 'minor', 'minor', 'major', 'major', 'minor', 'diminished']
const MAJOR_SEVENTH: ChordQualityId[] = ['major7', 'minor7', 'minor7', 'major7', 'dominant7', 'minor7', 'halfDiminished7']

export type DiatonicChord = {
  degree: number
  roman: string
  root: string
  quality: ChordQuality
  tones: FormulaTone[]
}

export function diatonicChords(keyName: string, sevenths = false): DiatonicChord[] {
  const key = parseKey(keyName)
  const scale = parseFormula('1 2 3 4 5 6 7', key).tones
  return scale.map((tone, index) => {
    const quality = qualityById(sevenths ? MAJOR_SEVENTH[index] : MAJOR_QUALITIES[index])
    return {
      degree: index + 1,
      roman: sevenths ? `${MAJOR_ROMAN[index]}${index === 4 ? '7' : index === 0 || index === 3 ? 'maj7' : '7'}` : MAJOR_ROMAN[index],
      root: tone.name,
      quality,
      tones: chordTones(tone.name, quality),
    }
  })
}

export function compatibleChords(scaleTones: readonly FormulaTone[], keyName: string): DiatonicChord[] {
  const scaleSet = new Set(scaleTones.map((tone) => tone.pitchClass))
  return diatonicChords(keyName).filter((chord) => chord.tones.every((tone) => scaleSet.has(tone.pitchClass)))
}

export type CharacteristicNote = {
  degreeLabel: string
  name: string
  reason: string
}

const MODE_CHARACTER: Record<string, { degree: string; reason: string }> = {
  dorian: { degree: '6', reason: 'The natural 6th is the Dorian color against natural minor.' },
  phrygian: { degree: '♭2', reason: 'The flat 2nd is the Phrygian color.' },
  lydian: { degree: '♯4', reason: 'The raised 4th is the Lydian color.' },
  mixolydian: { degree: '♭7', reason: 'The flat 7th is the Mixolydian color.' },
  locrian: { degree: '♭5', reason: 'The flat 5th makes Locrian unstable.' },
  blues: { degree: '♭5', reason: 'The blue note sits between the 4th and 5th.' },
}

export function characteristicNote(presetId: string | undefined, tones: readonly FormulaTone[]): CharacteristicNote | null {
  if (!presetId) return null
  const spec = MODE_CHARACTER[presetId]
  if (!spec) return null
  const tone = tones.find((item) => item.degreeLabel === spec.degree)
  if (!tone) return null
  return { degreeLabel: tone.degreeLabel, name: tone.name, reason: spec.reason }
}

export function scaleUseLine(presetId: string | undefined, keyName: string): string {
  if (presetId === 'major' || presetId === 'ionian') return `Play ${keyName} major over I, IV, and V. Target the third to state major quality.`
  if (presetId === 'natural-minor' || presetId === 'aeolian') return `Play ${keyName} natural minor over i, iv, and v. The flat third states minor quality.`
  if (presetId === 'dorian') return `Emphasize the natural 6th. Dorian sits well over a minor seventh chord.`
  if (presetId === 'mixolydian') return `Emphasize the flat 7th over a dominant seventh chord.`
  if (presetId === 'lydian') return `Emphasize the raised 4th over a major seventh chord.`
  if (presetId === 'phrygian') return `Emphasize the flat 2nd. The half step above the root is the color.`
  if (presetId === 'minor-pentatonic') return `A safe minor vocabulary. Add the blue note to make the blues scale.`
  if (presetId === 'major-pentatonic') return `A singable five-note major sound. Target 1, 3, and 5.`
  if (presetId === 'blues') return `Use the ♭5 as a passing color between 4 and 5.`
  if (presetId === 'harmonic-minor') return `The raised 7th pulls to the tonic. Common in classical and metal.`
  if (presetId === 'melodic-minor') return `Jazz minor: minor third with a major 6th and 7th.`
  return `Target chord tones from this collection, then connect them with the remaining scale notes.`
}

const CIRCLE = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F'] as const

export function circleOfFifths(): { key: string; relativeMinor: string }[] {
  return CIRCLE.map((key) => {
    const parsed = parseKey(key)
    return { key: parsed.name, relativeMinor: spellFromRoot(parsed, 6, 9) }
  })
}

export function closelyRelatedKeys(keyName: string): { label: string; key: string }[] {
  const key = parseKey(keyName)
  return [
    { label: 'Dominant', key: spellFromRoot(key, 5, 7) },
    { label: 'Subdominant', key: spellFromRoot(key, 4, 5) },
    { label: 'Relative minor', key: spellFromRoot(key, 6, 9) },
  ]
}

export function borrowedChords(keyName: string): { roman: string; name: string }[] {
  const key = parseKey(keyName)
  return [
    { roman: 'iv', name: `${spellFromRoot(key, 4, 5)}m` },
    { roman: '♭VII', name: spellFromRoot(key, 7, 10) },
    { roman: '♭VI', name: spellFromRoot(key, 6, 8) },
  ]
}

export function pivotChord(fromKey: string, toKey: string, roman: string): { from: string; to: string; chord: string } | null {
  const source = diatonicChords(fromKey).find((chord) => chord.roman === roman)
  if (!source) return null
  const target = romanForChord(toKey, source.root, source.quality.id)
  if (!target) return null
  return { from: roman, to: target, chord: `${source.root} ${source.quality.label}` }
}

export function romanForChord(keyName: string, chordRoot: string, qualityId: ChordQualityId): string | null {
  const match = diatonicChords(keyName, qualityId.endsWith('7') || qualityId.includes('9') || qualityId.includes('1')).find(
    (chord) => parseKey(chord.root).pitchClass === parseKey(chordRoot).pitchClass,
  )
  return match?.roman ?? null
}

export function keyFromUnknown(value: unknown): ParsedKey {
  return parseKey(typeof value === 'string' ? value : 'C')
}
