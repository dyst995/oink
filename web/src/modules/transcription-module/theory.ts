const C_MAJOR = [60, 62, 64, 65, 67, 69, 71, 72]

export type MelodyNote = {
  midi: number
  beats: number
}

export function makeMelody(length: number, seed: number): MelodyNote[] {
  const withRhythm = length >= 5
  return Array.from({ length }, (_, index) => ({
    midi: C_MAJOR[(seed * 3 + index * 2) % C_MAJOR.length] ?? 60,
    beats: withRhythm && index % 3 === 1 ? 0.5 : 1,
  }))
}

export function melodyMatches(answer: readonly number[], melody: readonly MelodyNote[]): boolean {
  return answer.length === melody.length && answer.every((midi, index) => midi % 12 === (melody[index]?.midi ?? 0) % 12)
}

export function rhythmLabel(melody: readonly MelodyNote[]): string {
  return melody.map((note) => (note.beats === 0.5 ? 'eighth' : 'quarter')).join(' · ')
}
