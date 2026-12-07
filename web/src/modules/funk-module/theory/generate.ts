import { mulberry32 } from '../../rhythm-module/theory/generate.ts'
import type { Articulation, FunkBar, FunkCell, FunkGroove } from './model.ts'
import { barFromPattern, cloneGroove } from './model.ts'

export type GenerateOptions = {
  bars: number
  subdivision: 'eighth' | 'sixteenth'
  difficulty: 1 | 2 | 3 | 4 | 5
  chordDensity: number
  muteDensity: number
  restDensity: number
  accentDensity: number
  syncopation: number
  allow: { chord: boolean; mute: boolean; rest: boolean; sustain: boolean }
  repetition: number
  complexity: number
  seed: number
}

export const DEFAULT_GENERATE: GenerateOptions = {
  bars: 1,
  subdivision: 'sixteenth',
  difficulty: 1,
  chordDensity: 0.25,
  muteDensity: 0.55,
  restDensity: 0.2,
  accentDensity: 0.25,
  syncopation: 0.15,
  allow: { chord: true, mute: true, rest: true, sustain: true },
  repetition: 0.85,
  complexity: 0.25,
  seed: 1,
}

const POOLS: Record<string, string[]> = {
  stream: ['xxxx', 'x-x-', 'xxxx', 'x-x-'],
  stab: ['cxxx', 'xcxc', 'cxxc', 'cxcx', 'c-c-'],
  offbeat: ['-x-x', '--x-', '---x', '-c-c', '--c-', '---c'],
  anticipate: ['xxxc', 'x-xc', '--xc', 'c--c'],
  sustain: ['csss', 'csxx', 'c-ss'],
  sparse: ['x---', 'c---', 'x--x', 'c--x'],
}

export function generateGroove(options: GenerateOptions, previous?: FunkGroove | null): FunkGroove {
  const random = mulberry32(options.seed >>> 0)
  const requested = clamp(options.bars, 1, 8)
  const source = previous ?? null
  const bars: FunkBar[] = []
  for (let index = 0; index < requested; index += 1) {
    const existing = source?.bars[index]
    if (existing?.locked) {
      bars.push(cloneBar(existing))
      continue
    }
    const bar = makeBar(options, random, existing?.chordId ?? 'dom9', existing?.root ?? 'E')
    if (existing) restoreLocks(bar, existing)
    bars.push(bar)
  }
  if (options.subdivision === 'sixteenth') applyCrossBar(bars, options, random)
  const base = source ? cloneGroove(source) : null
  return {
    id: base?.id ?? `generated-${options.seed}`,
    name: base?.name ?? 'Generated groove',
    stage: base?.stage ?? 7,
    summary: 'Generated pattern. Recognizable cells first, surprises only where the difficulty asks for them.',
    coaching:
      'Listen once. Then play every C, X, dash, and S while the strumming hand keeps the sixteenth-note motion, including the silent strokes. Locked cells were left as you set them.',
    bars,
    difficulty: options.difficulty,
    tab: base?.tab ?? '',
    collection: base?.collection ?? 'My grooves',
    custom: base?.custom ?? true,
  }
}

function makeBar(options: GenerateOptions, random: () => number, chordId: string, root: string): FunkBar {
  const cells: FunkCell[] = []
  let motif = pickMotif(options, random)
  const repetition = options.difficulty === 1 ? Math.max(options.repetition, 0.9) : options.repetition
  for (let beat = 0; beat < 4; beat += 1) {
    const vary = beat > 0 && random() > repetition
    const complex = options.difficulty >= 3 && options.complexity > 0.55 && beat === 3 && random() < options.complexity
    if (vary || complex) motif = pickMotif(options, random)
    cells.push(...motif.map((cell) => ({ ...cell })))
  }
  for (const cell of cells) cell.articulation = allowedArticulation(cell.articulation, options.allow)
  if (options.difficulty > 1) nudge(cells, options, random)
  if (options.subdivision === 'eighth') {
    for (let index = 1; index < cells.length; index += 2) {
      if (cells[index]?.locked) continue
      cells[index] = { articulation: 'rest', accent: false, locked: false }
    }
  }
  clearIllegalAccents(cells)
  if (options.difficulty === 1) {
    applyAccents(cells.slice(0, 4), options, random)
    for (let index = 4; index < cells.length; index += 1) cells[index].accent = cells[index % 4]?.accent ?? false
  } else {
    applyAccents(cells, options, random)
  }
  return { cells, locked: false, chordId, root }
}

function pickMotif(options: GenerateOptions, random: () => number): FunkCell[] {
  if (options.difficulty === 1) {
    if (options.chordDensity > options.muteDensity && options.allow.chord) return motifFrom(options.subdivision === 'eighth' ? 'c-c-' : 'cxxx')
    if (options.restDensity > 0.6 && options.allow.rest) return motifFrom('x---')
    return motifFrom(options.subdivision === 'eighth' ? 'x-x-' : 'xxxx')
  }
  const family = chooseFamily(options, random)
  const pool = POOLS[family] ?? POOLS.stream
  const pattern = pool[Math.floor(random() * pool.length)] ?? 'xxxx'
  return motifFrom(pattern)
}

function chooseFamily(options: GenerateOptions, random: () => number): string {
  const roll = random()
  if (options.difficulty >= 4 && options.syncopation > 0.55 && roll < options.syncopation) return 'anticipate'
  if (options.difficulty >= 3 && options.syncopation > 0.35 && roll < 0.45 + options.syncopation / 2) return 'offbeat'
  if (options.allow.sustain && options.difficulty >= 3 && roll > 0.82) return 'sustain'
  if (options.chordDensity >= options.muteDensity && options.chordDensity >= options.restDensity && options.allow.chord) return 'stab'
  if (options.restDensity > 0.45 && options.allow.rest) return 'sparse'
  return 'stream'
}

function motifFrom(pattern: string): FunkCell[] {
  return barFromPattern(pattern.repeat(4)).cells.slice(0, 4).map((cell) => ({ ...cell, accent: false }))
}

function allowedArticulation(articulation: Articulation, allow: GenerateOptions['allow']): Articulation {
  const ok = (value: Articulation) =>
    (value === 'chord' && allow.chord) ||
    (value === 'mute' && allow.mute) ||
    (value === 'rest' && allow.rest) ||
    (value === 'sustain' && allow.sustain)
  if (ok(articulation)) return articulation
  if (articulation === 'chord') return allow.mute ? 'mute' : allow.rest ? 'rest' : allow.sustain ? 'sustain' : 'rest'
  if (articulation === 'mute') return allow.chord ? 'chord' : allow.rest ? 'rest' : 'rest'
  if (articulation === 'sustain') return allow.chord ? 'chord' : allow.rest ? 'rest' : 'rest'
  return allow.mute ? 'mute' : allow.chord ? 'chord' : 'rest'
}

function nudge(cells: FunkCell[], options: GenerateOptions, random: () => number) {
  const weight = {
    chord: options.allow.chord ? clamp01(options.chordDensity) : 0,
    mute: options.allow.mute ? clamp01(options.muteDensity) : 0,
    rest: options.allow.rest ? clamp01(options.restDensity) : 0,
  }
  const sum = weight.chord + weight.mute + weight.rest || 1
  const target = {
    chord: Math.round((16 * weight.chord) / sum),
    mute: Math.round((16 * weight.mute) / sum),
    rest: Math.round((16 * weight.rest) / sum),
  }
  for (let step = 0; step < 8; step += 1) {
    const counts = tally(cells)
    if (counts.chord > target.chord && counts.mute < target.mute) {
      if (!convert(cells, 'chord', 'mute', random)) break
    } else if (counts.chord < target.chord && counts.mute > target.mute) {
      if (!convert(cells, 'mute', 'chord', random)) break
    } else if (counts.rest > target.rest && counts.mute < target.mute) {
      if (!convert(cells, 'rest', 'mute', random)) break
    } else if (counts.mute > target.mute && counts.rest < target.rest) {
      if (!convert(cells, 'mute', 'rest', random)) break
    } else {
      break
    }
  }
}

function tally(cells: FunkCell[]) {
  return {
    chord: cells.filter((cell) => cell.articulation === 'chord').length,
    mute: cells.filter((cell) => cell.articulation === 'mute').length,
    rest: cells.filter((cell) => cell.articulation === 'rest' || cell.articulation === 'sustain').length,
  }
}

function convert(cells: FunkCell[], from: Articulation, to: Articulation, random: () => number): boolean {
  const indexes = cells.map((cell, index) => (cell.articulation === from && !cell.locked ? index : -1)).filter((index) => index >= 0)
  if (!indexes.length) return false
  const index = indexes[Math.floor(random() * indexes.length)] ?? indexes[0]
  const cell = cells[index]
  if (!cell) return false
  cell.articulation = to
  if (to !== 'chord' && to !== 'mute') cell.accent = false
  return true
}

function clearIllegalAccents(cells: FunkCell[]) {
  for (const cell of cells) {
    if (cell.articulation !== 'chord' && cell.articulation !== 'mute') cell.accent = false
  }
}

function applyAccents(cells: FunkCell[], options: GenerateOptions, random: () => number) {
  for (const cell of cells) cell.accent = false
  const accentable = cells
    .map((cell, index) => ({ cell, index }))
    .filter((item) => item.cell.articulation === 'chord' || item.cell.articulation === 'mute')
  const count = Math.round(clamp01(options.accentDensity) * accentable.length)
  const preferred = accentable.filter((item) => {
    const sub = item.index % 4
    const beat = Math.floor(item.index / 4)
    if (options.syncopation >= 0.5) return sub !== 0
    return sub === 0 && (beat === 1 || beat === 3 || item.index === 0)
  })
  const ordered = [...preferred, ...accentable.filter((item) => !preferred.includes(item))]
  for (let index = 0; index < count && index < ordered.length; index += 1) {
    const pick = options.difficulty >= 4 && random() > 0.7 ? ordered[Math.floor(random() * ordered.length)] : ordered[index]
    if (pick) pick.cell.accent = true
  }
}

function applyCrossBar(bars: FunkBar[], options: GenerateOptions, random: () => number) {
  if (options.syncopation < 0.7 || options.difficulty < 4 || !options.allow.chord) return
  const pairs = bars.length === 1 ? [{ left: bars[0], right: bars[0] }] : bars.slice(0, -1).map((left, index) => ({ left, right: bars[index + 1] }))
  for (const pair of pairs) {
    if (!pair.left || !pair.right || random() > options.syncopation) continue
    const last = pair.left.cells[15]
    const first = pair.right.cells[0]
    if (last && !last.locked) {
      last.articulation = 'chord'
      last.accent = true
    }
    if (first && !first.locked && first !== last) {
      first.articulation = options.allow.sustain ? 'sustain' : options.allow.rest ? 'rest' : first.articulation
      first.accent = false
    }
  }
}

function restoreLocks(bar: FunkBar, existing: FunkBar) {
  existing.cells.forEach((cell, index) => {
    if (!cell.locked) return
    bar.cells[index] = { ...cell }
  })
  bar.chordId = existing.chordId
  bar.root = existing.root
}

function cloneBar(bar: FunkBar): FunkBar {
  return structuredClone(bar)
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, Math.round(value)))
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(1, Math.max(0, value))
}
