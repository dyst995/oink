export const CELLS_PER_BAR = 16

export const COUNT = ['1', 'e', '&', 'a', '2', 'e', '&', 'a', '3', 'e', '&', 'a', '4', 'e', '&', 'a'] as const

export type Articulation = 'rest' | 'mute' | 'chord' | 'sustain'
export type StrokeDirection = 'D' | 'U'
export type FunkStage = 1 | 2 | 3 | 4 | 5 | 6 | 7
export type EditTool = 'sound' | 'accent' | 'lock'
export type ClickDivision = 'quarter' | 'eighth' | 'sixteenth'
export type Mastery = 'learning' | 'practicing' | 'comfortable' | 'mastered'

export type FunkCell = {
  articulation: Articulation
  accent: boolean
  locked: boolean
}

export type FunkBar = {
  cells: FunkCell[]
  locked: boolean
  chordId: string
  root: string
}

export type FunkGroove = {
  id: string
  name: string
  stage: FunkStage
  summary: string
  coaching: string
  bars: FunkBar[]
  difficulty: 1 | 2 | 3 | 4 | 5
  tab: string
  collection: string
  custom: boolean
}

const CHAR: Record<string, Pick<FunkCell, 'articulation' | 'accent'>> = {
  '-': { articulation: 'rest', accent: false },
  '.': { articulation: 'rest', accent: false },
  x: { articulation: 'mute', accent: false },
  X: { articulation: 'mute', accent: true },
  c: { articulation: 'chord', accent: false },
  C: { articulation: 'chord', accent: true },
  s: { articulation: 'sustain', accent: false },
}

const NEXT: Articulation[] = ['rest', 'mute', 'chord', 'sustain']

export function emptyCell(): FunkCell {
  return { articulation: 'rest', accent: false, locked: false }
}

export function strokeDirection(index: number): StrokeDirection {
  return index % 2 === 0 ? 'D' : 'U'
}

export function cellSymbol(cell: FunkCell): string {
  if (cell.articulation === 'chord') return 'C'
  if (cell.articulation === 'mute') return 'X'
  if (cell.articulation === 'sustain') return 'S'
  return '–'
}

export function cellLabel(cell: FunkCell, index: number): string {
  const beat = COUNT[index] ?? String(index + 1)
  const direction = strokeDirection(index) === 'D' ? 'downstroke' : 'upstroke'
  const sound =
    cell.articulation === 'chord'
      ? 'sounded chord'
      : cell.articulation === 'mute'
        ? 'muted stroke'
        : cell.articulation === 'sustain'
          ? 'sustain'
          : 'silent stroke'
  const accent = cell.accent ? ', accented' : ''
  const locked = cell.locked ? ', locked' : ''
  return `Subdivision ${beat}, ${direction}, ${sound}${accent}${locked}`
}

export function cycleArticulation(cell: FunkCell): FunkCell {
  const index = NEXT.indexOf(cell.articulation)
  const articulation = NEXT[(index + 1) % NEXT.length] ?? 'rest'
  const accent = articulation === 'chord' || articulation === 'mute' ? cell.accent : false
  return { ...cell, articulation, accent }
}

export function toggleAccent(cell: FunkCell): FunkCell {
  if (cell.articulation !== 'chord' && cell.articulation !== 'mute') return { ...cell, accent: false }
  return { ...cell, accent: !cell.accent }
}

export function barFromPattern(pattern: string, chordId = 'dom9', root = 'E'): FunkBar {
  const chars = [...pattern].filter((char) => CHAR[char])
  if (chars.length !== CELLS_PER_BAR) {
    throw new Error(`A funk bar needs 16 cells, got ${chars.length} from "${pattern}"`)
  }
  return {
    locked: false,
    chordId,
    root,
    cells: chars.map((char) => ({ ...CHAR[char], locked: false })),
  }
}

/** Four-cell beats, or one 16-cell bar. Spaces are ignored by the parser. */
export function line(beats: string[], chordId = 'dom9', root = 'E'): FunkBar {
  for (const beat of beats) {
    const count = [...beat].filter((char) => CHAR[char]).length
    if (count !== 4) throw new Error(`Each beat needs 4 cells: "${beat}"`)
  }
  return barFromPattern(beats.join(''), chordId, root)
}

export function repeatBeat(beat: string, chordId = 'dom9', root = 'E'): FunkBar {
  return line([beat, beat, beat, beat], chordId, root)
}

export function describeBar(bar: FunkBar): string {
  const chunks: string[] = []
  for (let index = 0; index < CELLS_PER_BAR; index += 4) {
    chunks.push(
      bar.cells
        .slice(index, index + 4)
        .map((cell) => (cell.accent ? `>${cellSymbol(cell)}` : cellSymbol(cell)))
        .join(' '),
    )
  }
  return chunks.join(' | ')
}

export function cloneGroove(groove: FunkGroove): FunkGroove {
  return structuredClone(groove)
}

export function blankGroove(name = 'New groove'): FunkGroove {
  return {
    id: `custom-${Date.now()}`,
    name,
    stage: 7,
    summary: 'A groove you can edit from an empty bar.',
    coaching: 'Click each subdivision. C is a sounded stroke, X is muted, – is a silent stroke, and S lets the previous sound ring. The strum direction stays on the grid even when the stroke is silent.',
    bars: [repeatBeat('----')],
    difficulty: 1,
    tab: '',
    collection: 'My grooves',
    custom: true,
  }
}

export const GROOVE_FILE_KIND = 'fretwise-funk-groove'

export type GrooveFile = {
  kind: typeof GROOVE_FILE_KIND
  version: 1
  groove: FunkGroove
}
