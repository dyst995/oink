import type { Mix } from '../rhythm-module/audio/sounds.ts'
import type { TempoSpan } from '../rhythm-module/theory/tempo.ts'
import type { GenerateOptions } from './theory/generate.ts'
import { GROOVE_FILE_KIND, type FunkGroove, type FunkStage, type Mastery } from './theory/model.ts'
import type { FunkPlayback } from './theory/playback.ts'
import {
  normalizeGroove,
  type ExerciseProgress,
  type FunkSettings,
  type FunkStore,
} from './storage.ts'

export const MASTERY: Mastery[] = ['learning', 'practicing', 'comfortable', 'mastered']

export function playbackFrom(settings: FunkSettings, groove: FunkGroove): FunkPlayback {
  return {
    bpm: settings.bpm,
    countInBars: settings.countInBars,
    repetitions: settings.repetitions,
    click: settings.click,
    accentDownbeat: settings.accentDownbeat,
    accentBackbeat: settings.accentBackbeat,
    layers: settings.layers,
    tempo: settings.tempo,
    loopStart: settings.loopStart,
    loopEnd: settings.loopEnd,
    groove,
  }
}

export function funkMix(settings: FunkSettings): Mix {
  return {
    master: settings.volumes.master,
    accent: settings.volumes.click,
    beat: settings.volumes.click,
    subdivision: Math.min(1, settings.volumes.click * 0.72),
    click: 'digital',
    chord: settings.volumes.chord,
    mute: settings.volumes.mute,
    funkAccent: settings.volumes.accent,
  }
}

export function cycle(cell: FunkGroove['bars'][number]['cells'][number]) {
  const order = ['rest', 'mute', 'chord', 'sustain'] as const
  const articulation = order[(order.indexOf(cell.articulation) + 1) % order.length] ?? 'rest'
  return { ...cell, articulation, accent: articulation === 'chord' || articulation === 'mute' ? cell.accent : false }
}

export function toggle(cell: FunkGroove['bars'][number]['cells'][number]) {
  if (cell.articulation !== 'chord' && cell.articulation !== 'mute') return { ...cell, accent: false }
  return { ...cell, accent: !cell.accent }
}

export function emptyProgress(bpm: number): ExerciseProgress {
  return { status: 'learning', reps: 0, bars: 0, comfortableBpm: bpm, cleanBpm: bpm, favorite: false, lastAt: '' }
}

export function setProgress(
  setStore: (update: (current: FunkStore) => FunkStore) => void,
  id: string,
  patch: Partial<ExerciseProgress>,
  bpm: number,
) {
  setStore((current) => {
    const prev = current.progress[id] ?? emptyProgress(bpm)
    const next = { ...prev, ...patch }
    if (patch.comfortableBpm != null) next.comfortableBpm = Math.min(300, Math.max(20, Math.round(patch.comfortableBpm) || prev.comfortableBpm))
    if (patch.cleanBpm != null) next.cleanBpm = Math.min(300, Math.max(20, Math.round(patch.cleanBpm) || prev.cleanBpm))
    return { ...current, progress: { ...current.progress, [id]: next } }
  })
}

export function applySpans(patch: (settings: Partial<FunkSettings>) => void, settings: FunkSettings, spans: TempoSpan[]) {
  patch({ tempo: { ...settings.tempo, kind: 'bars', spans } })
}

export function replaceSpan(spans: TempoSpan[], index: number, patch: Partial<TempoSpan>): TempoSpan[] {
  return spans.map((span, item) => (item === index ? { ...span, ...patch } : span))
}

export function omit(drafts: Record<string, FunkGroove>, id: string): Record<string, FunkGroove> {
  const next = { ...drafts }
  delete next[id]
  return next
}

export function slug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'funk-groove'
}

export function download(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function importText(
  text: string,
  setStore: (update: (current: FunkStore) => FunkStore) => void,
  setNotice: (notice: string) => void,
  setStage: (stage: FunkStage | 'saved') => void,
) {
  let parsed: unknown
  try {
    parsed = JSON.parse(text) as unknown
  } catch {
    setNotice('That file is not valid JSON.')
    return
  }
  const record = typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : null
  if (!record || record.kind !== GROOVE_FILE_KIND) {
    setNotice('That file is not a Fretwise funk groove.')
    return
  }
  const raw = Array.isArray(record.grooves) ? record.grooves : record.groove ? [record.groove] : []
  const grooves = raw.flatMap((item) => {
    const groove = normalizeGroove(item)
    if (!groove) return []
    return [{ ...groove, id: `custom-${Date.now()}-${Math.floor(Math.random() * 1000)}`, custom: true }]
  })
  if (!grooves.length) {
    setNotice('No grooves were found in that file.')
    return
  }
  setStore((current) => ({
    ...current,
    custom: [...grooves, ...current.custom].slice(0, 40),
    settings: { ...current.settings, activeId: grooves[0].id, loopStart: 0, loopEnd: Math.max(0, grooves[0].bars.length - 1) },
  }))
  setStage('saved')
  setNotice(`Imported ${grooves.length} groove${grooves.length === 1 ? '' : 's'}.`)
}

export function clampLevel(value: number): GenerateOptions['difficulty'] {
  const level = Math.min(5, Math.max(1, Math.round(value) || 1))
  return level as GenerateOptions['difficulty']
}
