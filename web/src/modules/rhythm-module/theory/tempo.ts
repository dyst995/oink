import { clampBpm } from './duration.ts'

export type TempoKind = 'steady' | 'ladder' | 'bars'

export type TempoSpan = {
  bars: number
  bpm: number
}

export type TempoPlace = {
  index: number
  bpm: number
  bars: number
  /** 0-based bar inside this tempo. */
  barInSpan: number
  /** First play bar of this tempo, counting from 1. */
  startBar: number
  holding: boolean
}

export type TempoSettings = {
  enabled: boolean
  targetBpm: number
  increment: number
  barsPerStep: number
  manual: boolean
  repeat: boolean
  approvedStep: number
  /** Steady uses the main BPM. Ladder steps toward a target. Bars follows the tempo list. */
  kind: TempoKind
  spans: TempoSpan[]
  /** When the bar list finishes, play it again from the first tempo. */
  loop: boolean
}

export function bpmForBar(tempo: TempoSettings, startBpm: number, bar: number): number {
  const start = clampBpm(startBpm)
  if (!tempo.enabled || bar < 0) return start
  const bars = Math.max(1, Math.round(tempo.barsPerStep))
  const autoStep = Math.floor(bar / bars)
  const step = tempo.repeat || tempo.manual ? Math.min(Math.max(0, tempo.approvedStep), autoStep) : autoStep
  const raw = start + step * tempo.increment
  const capped = tempo.increment >= 0 ? Math.min(raw, tempo.targetBpm) : Math.max(raw, tempo.targetBpm)
  return clampBpm(capped)
}

export function sanitizeTempoMap(spans: TempoSpan[], fallbackBpm: number): TempoSpan[] {
  const fallback = clampBpm(fallbackBpm)
  const clean: TempoSpan[] = []
  for (const span of spans) {
    if (clean.length >= 24) break
    const bars = Math.min(64, Math.max(1, Math.round(Number(span?.bars)) || 1))
    const bpm = clampBpm(Number(span?.bpm) || fallback)
    clean.push({ bars, bpm })
  }
  return clean.length ? clean : [{ bars: 4, bpm: fallback }]
}

export function tempoAtBar(spans: TempoSpan[], loop: boolean, playBar: number, fallbackBpm: number): TempoPlace {
  const list = sanitizeTempoMap(spans, fallbackBpm)
  const total = list.reduce((sum, span) => sum + span.bars, 0)
  if (playBar < 0) return placeSpan(list, 0, 0, false)
  if (!loop && playBar >= total) {
    const index = list.length - 1
    return placeSpan(list, index, list[index].bars - 1, true)
  }
  const bar = loop ? playBar % total : playBar
  let cursor = 0
  for (let index = 0; index < list.length; index += 1) {
    const span = list[index]
    if (bar < cursor + span.bars) return placeSpan(list, index, bar - cursor, false)
    cursor += span.bars
  }
  return placeSpan(list, list.length - 1, 0, !loop)
}

export function bpmFromMap(spans: TempoSpan[], loop: boolean, playBar: number, fallbackBpm: number): number {
  return tempoAtBar(spans, loop, playBar, fallbackBpm).bpm
}

export function describeTempoMap(spans: TempoSpan[], loop: boolean, fallbackBpm: number): string {
  const list = sanitizeTempoMap(spans, fallbackBpm)
  const phrase = list
    .map((span) => `${span.bars} ${span.bars === 1 ? 'bar' : 'bars'} at ${span.bpm} BPM`)
    .join(', then ')
  if (loop) return `Repeats: ${phrase}.`
  return `Plays once: ${phrase}. After that, the last tempo keeps going.`
}

function placeSpan(list: TempoSpan[], index: number, barInSpan: number, holding: boolean): TempoPlace {
  const span = list[index] ?? { bars: 4, bpm: 80 }
  const startBar = list.slice(0, index).reduce((sum, item) => sum + item.bars, 0) + 1
  return {
    index,
    bpm: span.bpm,
    bars: span.bars,
    barInSpan,
    startBar,
    holding,
  }
}

export function nextTempoStep(tempo: TempoSettings, startBpm: number, bar: number): number | null {
  if (!tempo.enabled || tempo.repeat) return null
  const bars = Math.max(1, Math.round(tempo.barsPerStep))
  const autoStep = Math.floor(Math.max(0, bar) / bars)
  if (!tempo.manual || autoStep <= tempo.approvedStep) return null
  return bpmForBar({ ...tempo, manual: false, approvedStep: autoStep }, startBpm, bar)
}
