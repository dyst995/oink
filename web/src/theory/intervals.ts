import { parseFormula, parseKey, type FormulaTone } from './formula.ts'
import { GUITAR_STRINGS, midiAt, pitchClassAt } from './pitch.ts'

export const INTERVAL_CHOICES = [
  { id: 'm2', label: 'Minor 2nd', formula: '1 b2' },
  { id: 'M2', label: 'Major 2nd', formula: '1 2' },
  { id: 'm3', label: 'Minor 3rd', formula: '1 b3' },
  { id: 'M3', label: 'Major 3rd', formula: '1 3' },
  { id: 'P4', label: 'Perfect 4th', formula: '1 4' },
  { id: 'TT', label: 'Tritone', formula: '1 b5' },
  { id: 'P5', label: 'Perfect 5th', formula: '1 5' },
  { id: 'm6', label: 'Minor 6th', formula: '1 b6' },
  { id: 'M6', label: 'Major 6th', formula: '1 6' },
  { id: 'm7', label: 'Minor 7th', formula: '1 b7' },
  { id: 'M7', label: 'Major 7th', formula: '1 7' },
  { id: 'P8', label: 'Octave', formula: '1 8' },
] as const

export type IntervalHit = {
  stringId: string
  stringNumber: number
  fret: number
  midi: number
  name: string
}

export function intervalTones(root: string, formula: string): FormulaTone[] {
  return parseFormula(formula, parseKey(root)).tones
}

export function intervalHits(tones: readonly FormulaTone[]): IntervalHit[] {
  const wanted = new Set(tones.map((tone) => tone.pitchClass))
  const hits: IntervalHit[] = []
  for (const string of GUITAR_STRINGS) {
    for (let fret = 0; fret <= 15; fret += 1) {
      const pitchClass = pitchClassAt(string.openPitchClass, fret)
      if (!wanted.has(pitchClass)) continue
      const tone = tones.find((item) => item.pitchClass === pitchClass)
      hits.push({
        stringId: string.id,
        stringNumber: string.number,
        fret,
        midi: midiAt(string.openMidi, fret),
        name: tone?.name ?? '',
      })
    }
  }
  return hits
}

export function sameStringPairs(hits: readonly IntervalHit[]): { from: IntervalHit; to: IntervalHit }[] {
  const pairs: { from: IntervalHit; to: IntervalHit }[] = []
  for (const from of hits) {
    for (const to of hits) {
      if (from.stringId !== to.stringId || to.fret <= from.fret) continue
      if (to.midi - from.midi > 0 && to.midi - from.midi <= 12) pairs.push({ from, to })
    }
  }
  return pairs.slice(0, 12)
}

export function crossStringPairs(hits: readonly IntervalHit[]): { from: IntervalHit; to: IntervalHit }[] {
  const pairs: { from: IntervalHit; to: IntervalHit }[] = []
  for (const from of hits) {
    for (const to of hits) {
      if (from.stringId === to.stringId) continue
      if (Math.abs(from.stringNumber - to.stringNumber) !== 1) continue
      if (Math.abs(from.fret - to.fret) > 3) continue
      if (to.midi > from.midi && to.midi - from.midi <= 12) pairs.push({ from, to })
    }
  }
  return pairs.slice(0, 12)
}
