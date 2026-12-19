import { GUITAR_STRINGS } from '../../theory/pitch.ts'

export type TabNote = { stringNumber: number; fret: number; midi: number; name: string }

export const TAB_PHRASE: TabNote[] = [
  { stringNumber: 5, fret: 3, midi: 48, name: 'C' },
  { stringNumber: 5, fret: 5, midi: 50, name: 'D' },
  { stringNumber: 4, fret: 5, midi: 55, name: 'G' },
  { stringNumber: 4, fret: 7, midi: 57, name: 'A' },
]

export function renderTab(notes: readonly TabNote[]): string {
  const lines = [1, 2, 3, 4, 5, 6].map((number) => {
    const label = GUITAR_STRINGS.find((string) => string.number === number)?.label ?? String(number)
    const cells = notes.map((note) => (note.stringNumber === number ? String(note.fret).padStart(2, '-') : '--'))
    return `${label}|${cells.join('-')}|`
  })
  return lines.join('\n')
}
