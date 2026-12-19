export const IMPROV_PROGRESSIONS = [
  { id: 'I-IV-V', label: 'I–IV–V', degrees: [1, 4, 5] },
  { id: 'ii-V-I', label: 'ii–V–I', degrees: [2, 5, 1] },
  { id: 'I-V-vi-IV', label: 'I–V–vi–IV', degrees: [1, 5, 6, 4] },
] as const

export function improvScaleFormula(scaleId: 'major' | 'dorian' | 'minor-pentatonic'): string {
  if (scaleId === 'dorian') return '1 2 b3 4 5 6 b7'
  if (scaleId === 'minor-pentatonic') return '1 b3 4 5 b7'
  return '1 2 3 4 5 6 7'
}
