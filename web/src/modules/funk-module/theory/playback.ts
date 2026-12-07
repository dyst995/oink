import { barTicks, beatTicks, clampBpm, type TimeSignature } from '../../rhythm-module/theory/duration.ts'
import type { FunkVoice, TransportSpec, Voice } from '../../rhythm-module/theory/schedule.ts'
import { bpmFromMap } from '../../rhythm-module/theory/tempo.ts'
import type { TempoSpan } from '../../rhythm-module/theory/tempo.ts'
import type { ClickDivision, FunkCell, FunkGroove } from './model.ts'
import { CELLS_PER_BAR } from './model.ts'

export const FUNK_SIGNATURE: TimeSignature = { numerator: 4, denominator: 4, beatGroup: 1 }
export const FUNK_SLOT = 60

export type FunkLayers = {
  click: boolean
  chord: boolean
  mute: boolean
  accent: boolean
}

export type FunkTempoMode = 'steady' | 'bars'

export type FunkTempo = {
  kind: FunkTempoMode
  loop: boolean
  spans: TempoSpan[]
}

export type FunkPlayback = {
  bpm: number
  countInBars: number
  repetitions: number
  click: ClickDivision
  accentDownbeat: boolean
  accentBackbeat: boolean
  layers: FunkLayers
  tempo: FunkTempo
  loopStart: number
  loopEnd: number
  groove: FunkGroove
}

export type LoopBounds = { start: number; end: number; span: number }

export function loopBounds(groove: FunkGroove, start: number, end: number): LoopBounds {
  const count = Math.max(1, groove.bars.length)
  const loopStart = clampIndex(start, count)
  const loopEnd = Math.min(count - 1, Math.max(loopStart, Math.round(Number(end)) || loopStart))
  return { start: loopStart, end: loopEnd, span: loopEnd - loopStart + 1 }
}

export function playhead(playBar: number, groove: FunkGroove, start: number, end: number): { barIndex: number; inLoop: number } {
  const bounds = loopBounds(groove, start, end)
  const inLoop = ((playBar % bounds.span) + bounds.span) % bounds.span
  return { barIndex: bounds.start + inLoop, inLoop }
}

export function openingBpm(playback: FunkPlayback): number {
  if (playback.tempo.kind === 'bars') return bpmFromMap(playback.tempo.spans, playback.tempo.loop, 0, playback.bpm)
  return clampBpm(playback.bpm)
}

export function buildFunkSpec(read: () => FunkPlayback): TransportSpec {
  const countInBars = Math.max(0, Math.round(read().countInBars))
  const bar = barTicks(FUNK_SIGNATURE)
  const beat = beatTicks(FUNK_SIGNATURE)
  return {
    signature: FUNK_SIGNATURE,
    countInBars,
    slotTicksAt() {
      return FUNK_SLOT
    },
    voicesAt(tick) {
      return voicesFor(read(), tick, countInBars)
    },
    resolveBpm(tick, previous) {
      if (beat <= 0 || tick % beat !== 0) return previous
      const current = read()
      const playBar = Math.floor(tick / bar) - countInBars
      if (current.tempo.kind === 'bars') return bpmFromMap(current.tempo.spans, current.tempo.loop, playBar, current.bpm)
      return clampBpm(current.bpm)
    },
    doneAt(tick) {
      const current = read()
      const repetitions = Math.max(0, Math.round(current.repetitions))
      if (repetitions <= 0) return false
      const span = loopBounds(current.groove, current.loopStart, current.loopEnd).span
      const playTick = tick - countInBars * bar
      return playTick >= repetitions * span * bar
    },
  }
}

export function voicesFor(playback: FunkPlayback, tick: number, countInBars: number): Voice[] {
  const bar = barTicks(FUNK_SIGNATURE)
  const barIndex = Math.floor(tick / bar)
  const slot = Math.floor((tick % bar) / FUNK_SLOT)
  const voices: Voice[] = []
  if (playback.layers.click) voices.push(...clickVoices(slot, playback))
  if (barIndex < countInBars) return voices
  const attack = grooveAttack(playback, barIndex - countInBars, slot)
  if (attack) voices.push(attack)
  return voices
}

export function grooveAttack(playback: FunkPlayback, playBar: number, slot: number): FunkVoice | null {
  if (playBar < 0 || slot < 0 || slot >= CELLS_PER_BAR) return null
  const head = playhead(playBar, playback.groove, playback.loopStart, playback.loopEnd)
  const cell = playback.groove.bars[head.barIndex]?.cells[slot]
  if (!cell || cell.articulation === 'rest' || cell.articulation === 'sustain') return null
  if (cell.articulation === 'mute') {
    if (!playback.layers.mute) return null
    return cell.accent && playback.layers.accent ? 'funk-mute-accent' : 'funk-mute'
  }
  if (!playback.layers.chord) return null
  const hold = holdSlots(playback, head.barIndex, slot)
  const bucket = hold >= 8 ? 8 : hold >= 4 ? 4 : hold >= 2 ? 2 : 1
  const accent = cell.accent && playback.layers.accent
  if (bucket === 1) return accent ? 'funk-chord-accent' : 'funk-chord'
  return (accent ? `funk-chord-accent-h${bucket}` : `funk-chord-h${bucket}`) as FunkVoice
}

function holdSlots(playback: FunkPlayback, barIndex: number, slot: number): number {
  const bounds = loopBounds(playback.groove, playback.loopStart, playback.loopEnd)
  let count = 1
  let bar = barIndex
  let cell = slot + 1
  for (let guard = 0; guard < bounds.span * CELLS_PER_BAR; guard += 1) {
    if (cell >= CELLS_PER_BAR) {
      cell = 0
      const next = bar + 1
      bar = next > bounds.end ? bounds.start : next
    }
    const articulation = playback.groove.bars[bar]?.cells[cell]?.articulation
    if (articulation !== 'sustain') break
    count += 1
    cell += 1
    if (count > 8) break
  }
  return count
}

function clickVoices(slot: number, playback: FunkPlayback): Voice[] {
  const beat = Math.floor(slot / 4)
  const sub = slot % 4
  const onQuarter = sub === 0
  const onEighth = sub % 2 === 0
  const audible =
    playback.click === 'sixteenth' || (playback.click === 'eighth' && onEighth) || (playback.click === 'quarter' && onQuarter)
  if (!audible) return []
  const accented =
    onQuarter && ((beat === 0 && playback.accentDownbeat) || ((beat === 1 || beat === 3) && playback.accentBackbeat))
  if (accented) return ['accent']
  if (onQuarter) return ['beat']
  return ['subdivision']
}

function clampIndex(value: number, count: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(count - 1, Math.max(0, Math.round(value)))
}

export function beatCells(bar: { cells: FunkCell[] }, beat: number): FunkCell[] {
  return bar.cells.slice(beat * 4, beat * 4 + 4)
}
