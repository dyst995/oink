import { chordSymbol, chordTones, qualityById, type ChordQualityId } from '../../theory/harmony.ts'
import { GUITAR_STRINGS, guitarString, midiAt, parseKey, pitchClassAt } from '../../theory/pitch.ts'
import type { FormulaTone } from '../../theory/formula.ts'

export type VoicingKind = 'close' | 'shell' | 'drop2' | 'drop3'

export type VoicingNote = {
  stringId: string
  stringNumber: number
  fret: number
  midi: number
  pitchClass: number
  name: string
  degreeLabel: string
}

export type GuitarVoicing = {
  id: string
  kind: VoicingKind
  inversion: number
  stringSet: string
  notes: VoicingNote[]
  bassKey: string
  visibleNotes: string[]
  tones: FormulaTone[]
  symbol: string
}

export const VOICING_STRING_SETS = [
  { id: '6543', label: 'Strings 6–3', numbers: [6, 5, 4, 3] },
  { id: '5432', label: 'Strings 5–2', numbers: [5, 4, 3, 2] },
  { id: '4321', label: 'Strings 4–1', numbers: [4, 3, 2, 1] },
  { id: '6432', label: 'Strings 6–4–3–2', numbers: [6, 4, 3, 2] },
  { id: '5321', label: 'Strings 5–3–2–1', numbers: [5, 3, 2, 1] },
] as const

function requiredDegrees(qualityId: ChordQualityId, kind: VoicingKind): string[] {
  const quality = qualityById(qualityId)
  const third = quality.formula.includes('b3') ? '♭3' : '3'
  const seventh = quality.formula.includes('bb7') ? '𝄫7' : quality.formula.includes('b7') ? '♭7' : quality.formula.includes(' 7') || quality.formula.endsWith('7') ? '7' : null
  if (kind === 'shell') {
    return seventh ? ['1', third, seventh] : ['1', third]
  }
  if (quality.family === 'triad') return ['1', third, quality.formula.includes('b5') ? '♭5' : quality.formula.includes('#5') ? '♯5' : '5']
  const extension = quality.formula.includes('13') ? '13' : quality.formula.includes('11') ? '11' : quality.formula.includes('9') ? '9' : null
  return extension && seventh ? [third, seventh, extension] : seventh ? ['1', third, seventh] : ['1', third]
}

function candidates(stringNumber: number, pitchClasses: ReadonlySet<number>, fretMin: number, fretMax: number): number[] {
  const string = guitarString(stringNumber)
  const frets: number[] = []
  for (let fret = fretMin; fret <= fretMax; fret += 1) {
    if (pitchClasses.has(pitchClassAt(string.openPitchClass, fret))) frets.push(fret)
  }
  return frets
}

function product(lists: number[][]): number[][] {
  return lists.reduce<number[][]>((rows, list) => rows.flatMap((row) => list.map((item) => [...row, item])), [[]])
}

function span(frets: readonly number[]): number {
  const used = frets.filter((fret) => fret > 0)
  if (used.length === 0) return 0
  return Math.max(...used) - Math.min(...used)
}

export function buildVoicings(
  root: string,
  qualityId: ChordQualityId,
  kind: VoicingKind,
  stringSetId: string,
  fretMin = 0,
  fretMax = 12,
): GuitarVoicing[] {
  const quality = qualityById(qualityId)
  const tones = chordTones(root, quality)
  const byClass = new Map(tones.map((tone) => [tone.pitchClass, tone]))
  const needed = new Set(requiredDegrees(qualityId, kind))
  const pitchClasses = new Set(
    tones.filter((tone) => kind !== 'shell' || needed.has(tone.degreeLabel)).map((tone) => tone.pitchClass),
  )
  const set = VOICING_STRING_SETS.find((item) => item.id === stringSetId) ?? VOICING_STRING_SETS[0]
  const stringNumbers = kind === 'shell' ? set.numbers.slice(0, 3) : [...set.numbers]
  const lists = stringNumbers.map((number) => candidates(number, pitchClasses, fretMin, fretMax))
  if (lists.some((list) => list.length === 0)) return []

  const found: GuitarVoicing[] = []
  for (const frets of product(lists)) {
    if (span(frets) > 5) continue
    const notes = frets.map((fret, index) => {
      const string = guitarString(stringNumbers[index] ?? 6)
      const pitchClass = pitchClassAt(string.openPitchClass, fret)
      const tone = byClass.get(pitchClass)
      return {
        stringId: string.id,
        stringNumber: string.number,
        fret,
        midi: midiAt(string.openMidi, fret),
        pitchClass,
        name: tone?.name ?? '',
        degreeLabel: tone?.degreeLabel ?? '',
      }
    })
    const degrees = new Set(notes.map((note) => note.degreeLabel))
    if (![...needed].every((degree) => degrees.has(degree) || (degree === '3' && degrees.has('♭3')) || (degree === '♭3' && degrees.has('3')))) {
      continue
    }
    if ((kind === 'drop2' || kind === 'drop3') && notes.length === 4) {
      const ordered = [...notes].sort((a, b) => a.midi - b.midi)
      const closeSpan = (ordered[3]?.midi ?? 0) - (ordered[0]?.midi ?? 0)
      if (closeSpan <= 12) continue
    }
    const bass = [...notes].sort((a, b) => a.midi - b.midi)[0]
    const inversion = tones.findIndex((tone) => tone.pitchClass === bass?.pitchClass)
    found.push({
      id: `${kind}-${stringSetId}-${frets.join('-')}`,
      kind,
      inversion: Math.max(0, inversion),
      stringSet: stringSetId,
      notes,
      bassKey: bass ? `${bass.stringId}:${bass.fret}` : '',
      visibleNotes: notes.map((note) => `${note.stringId}:${note.fret}`),
      tones,
      symbol: chordSymbol(root, quality),
    })
    if (found.length >= 24) break
  }
  return found
}

export function voiceDistance(from: GuitarVoicing, to: GuitarVoicing): number {
  return to.notes.reduce((sum, note) => {
    const match = from.notes.find((item) => item.stringNumber === note.stringNumber)
    if (!match) return sum + 3
    return sum + Math.abs(match.fret - note.fret)
  }, 0)
}

export function nearestVoicing(previous: GuitarVoicing | null, options: readonly GuitarVoicing[]): GuitarVoicing | null {
  if (!options.length) return null
  if (!previous) return options[0] ?? null
  return [...options].sort((a, b) => voiceDistance(previous, a) - voiceDistance(previous, b))[0] ?? null
}

export function commonTones(a: GuitarVoicing, b: GuitarVoicing): number[] {
  const left = new Set(a.notes.map((note) => note.pitchClass))
  return [...new Set(b.notes.map((note) => note.pitchClass).filter((pitchClass) => left.has(pitchClass)))]
}

export function commonToneNames(a: GuitarVoicing, b: GuitarVoicing): string[] {
  const left = new Map(a.notes.map((note) => [note.pitchClass, note.name]))
  const names: string[] = []
  for (const note of b.notes) {
    const name = left.get(note.pitchClass)
    if (name && !names.includes(name)) names.push(name)
  }
  return names
}

export { GUITAR_STRINGS, parseKey }
