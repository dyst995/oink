import { diatonicChords, type DiatonicChord } from '../../theory/harmony.ts'

export const IMPROV_PROGRESSIONS = [
  { id: 'I-IV-V', label: 'I–IV–V', degrees: [1, 4, 5] },
  { id: 'ii-V-I', label: 'ii–V–I', degrees: [2, 5, 1] },
  { id: 'I-V-vi-IV', label: 'I–V–vi–IV', degrees: [1, 5, 6, 4] },
] as const

export type ImprovScaleId = 'major' | 'dorian' | 'minor-pentatonic'

export function improvScaleFormula(scaleId: ImprovScaleId): string {
  if (scaleId === 'dorian') return '1 2 b3 4 5 6 b7'
  if (scaleId === 'minor-pentatonic') return '1 b3 4 5 b7'
  return '1 2 3 4 5 6 7'
}

export function improvChord(keyName: string, progressionId: (typeof IMPROV_PROGRESSIONS)[number]['id'], chordIndex: number): DiatonicChord {
  const progression = IMPROV_PROGRESSIONS.find((item) => item.id === progressionId) ?? IMPROV_PROGRESSIONS[0]
  const degree = progression.degrees[chordIndex % progression.degrees.length] ?? 1
  const sevenths = progression.id === 'ii-V-I'
  return diatonicChords(keyName, sevenths)[degree - 1] ?? diatonicChords(keyName, sevenths)[0]
}

export function improvScaleRoot(scaleId: ImprovScaleId, keyName: string, chord: DiatonicChord): string {
  if (scaleId === 'major') return keyName
  if (chord.quality.id === 'minor' || chord.quality.id === 'minor7') return chord.root
  const two = diatonicChords(keyName)[1]
  return two?.root ?? keyName
}
