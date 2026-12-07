import type { TempoSpan } from '../rhythm-module/theory/tempo.ts'
import { sanitizeTempoMap } from '../rhythm-module/theory/tempo.ts'
import { clampBpm } from '../rhythm-module/theory/duration.ts'
import { catalogGroove } from './theory/catalog.ts'
import { CHORD_SHAPES, isRootName } from './theory/chords.ts'
import { DEFAULT_GENERATE, type GenerateOptions } from './theory/generate.ts'
import {
  CELLS_PER_BAR,
  cloneGroove,
  type Articulation,
  type ClickDivision,
  type EditTool,
  type FunkBar,
  type FunkCell,
  type FunkGroove,
  type FunkStage,
  type Mastery,
} from './theory/model.ts'
import type { FunkLayers, FunkTempo } from './theory/playback.ts'

export const FUNK_STORAGE_KEY = 'unfret.funk'

export type FunkVolumes = {
  master: number
  click: number
  chord: number
  mute: number
  accent: number
}

export type FunkSettings = {
  activeId: string
  bpm: number
  countInBars: number
  repetitions: number
  click: ClickDivision
  accentDownbeat: boolean
  accentBackbeat: boolean
  layers: FunkLayers
  volumes: FunkVolumes
  tempo: FunkTempo
  loopStart: number
  loopEnd: number
  tool: EditTool
}

export type ExerciseProgress = {
  status: Mastery
  reps: number
  bars: number
  comfortableBpm: number
  cleanBpm: number
  favorite: boolean
  lastAt: string
}

export type PracticeEntry = {
  at: string
  id: string
  name: string
  bars: number
  reps: number
  bpm: number
}

export type FunkStore = {
  settings: FunkSettings
  custom: FunkGroove[]
  drafts: Record<string, FunkGroove>
  progress: Record<string, ExerciseProgress>
  history: PracticeEntry[]
  generator: GenerateOptions
}

const ARTICULATIONS: Articulation[] = ['rest', 'mute', 'chord', 'sustain']
const CLICKS: ClickDivision[] = ['quarter', 'eighth', 'sixteenth']
const TOOLS: EditTool[] = ['sound', 'accent', 'lock']
const MASTERY: Mastery[] = ['learning', 'practicing', 'comfortable', 'mastered']
const STAGES: FunkStage[] = [1, 2, 3, 4, 5, 6, 7]

export const DEFAULT_SETTINGS: FunkSettings = {
  activeId: 'muted-eighths',
  bpm: 60,
  countInBars: 1,
  repetitions: 0,
  click: 'eighth',
  accentDownbeat: true,
  accentBackbeat: false,
  layers: { click: true, chord: true, mute: true, accent: true },
  volumes: { master: 0.8, click: 0.7, chord: 0.75, mute: 0.45, accent: 1 },
  tempo: {
    kind: 'steady',
    loop: true,
    spans: [
      { bars: 4, bpm: 50 },
      { bars: 4, bpm: 55 },
      { bars: 4, bpm: 60 },
      { bars: 4, bpm: 65 },
      { bars: 4, bpm: 70 },
      { bars: 4, bpm: 50 },
    ],
  },
  loopStart: 0,
  loopEnd: 0,
  tool: 'sound',
}

export function loadFunkStore(): FunkStore {
  const empty = emptyStore()
  try {
    if (typeof localStorage === 'undefined') return empty
    const raw = localStorage.getItem(FUNK_STORAGE_KEY)
    if (!raw) return empty
    return normalizeStore(JSON.parse(raw) as unknown)
  } catch {
    return empty
  }
}

export function saveFunkStore(store: FunkStore) {
  try {
    if (typeof localStorage === 'undefined') return
    localStorage.setItem(FUNK_STORAGE_KEY, JSON.stringify(store))
  } catch {
    /* ignore full or private storage */
  }
}

export function emptyStore(): FunkStore {
  return {
    settings: DEFAULT_SETTINGS,
    custom: [],
    drafts: {},
    progress: {},
    history: [],
    generator: DEFAULT_GENERATE,
  }
}

export function normalizeStore(value: unknown): FunkStore {
  const record = isRecord(value) ? value : {}
  const drafts: Record<string, FunkGroove> = {}
  if (isRecord(record.drafts)) {
    for (const [id, groove] of Object.entries(record.drafts)) {
      const clean = normalizeGroove(groove, id)
      if (clean) drafts[clean.id] = clean
    }
  }
  const progress: Record<string, ExerciseProgress> = {}
  if (isRecord(record.progress)) {
    for (const [id, item] of Object.entries(record.progress)) {
      progress[id] = normalizeProgress(item)
    }
  }
  return {
    settings: normalizeSettings(record.settings),
    custom: Array.isArray(record.custom) ? record.custom.flatMap((item) => normalizeGroove(item) ?? []).slice(0, 40) : [],
    drafts,
    progress,
    history: Array.isArray(record.history) ? record.history.flatMap((item) => normalizeEntry(item) ?? []).slice(-40) : [],
    generator: normalizeGenerator(record.generator),
  }
}

export function sourceGroove(store: FunkStore, id = store.settings.activeId): FunkGroove | null {
  return store.custom.find((groove) => groove.id === id) ?? catalogGroove(id)
}

export function workingGroove(store: FunkStore, id = store.settings.activeId): FunkGroove | null {
  const draft = store.drafts[id]
  if (draft) return cloneGroove(draft)
  const source = sourceGroove(store, id)
  return source ? cloneGroove(source) : null
}

function normalizeSettings(value: unknown): FunkSettings {
  const record = isRecord(value) ? value : {}
  const layers = isRecord(record.layers) ? record.layers : {}
  const volumes = isRecord(record.volumes) ? record.volumes : {}
  const tempo = isRecord(record.tempo) ? record.tempo : {}
  const spans = Array.isArray(tempo.spans) ? tempo.spans.flatMap(normalizeSpan) : DEFAULT_SETTINGS.tempo.spans
  return {
    activeId: typeof record.activeId === 'string' && record.activeId ? record.activeId : DEFAULT_SETTINGS.activeId,
    bpm: clampBpm(Number(record.bpm) || DEFAULT_SETTINGS.bpm),
    countInBars: clampCount(record.countInBars, 0, 4, 1),
    repetitions: clampCount(record.repetitions, 0, 99, 0),
    click: CLICKS.includes(record.click as ClickDivision) ? (record.click as ClickDivision) : 'eighth',
    accentDownbeat: record.accentDownbeat !== false,
    accentBackbeat: record.accentBackbeat === true,
    layers: {
      click: layers.click !== false,
      chord: layers.chord !== false,
      mute: layers.mute !== false,
      accent: layers.accent !== false,
    },
    volumes: {
      master: unit(volumes.master, 0.8),
      click: unit(volumes.click, 0.7),
      chord: unit(volumes.chord, 0.75),
      mute: unit(volumes.mute, 0.45),
      accent: unit(volumes.accent, 1),
    },
    tempo: {
      kind: tempo.kind === 'bars' ? 'bars' : 'steady',
      loop: tempo.loop !== false,
      spans: sanitizeTempoMap(spans, clampBpm(Number(record.bpm) || 60)),
    },
    loopStart: clampCount(record.loopStart, 0, 7, 0),
    loopEnd: clampCount(record.loopEnd, 0, 7, 0),
    tool: TOOLS.includes(record.tool as EditTool) ? (record.tool as EditTool) : 'sound',
  }
}

function normalizeGenerator(value: unknown): GenerateOptions {
  const record = isRecord(value) ? value : {}
  const allow = isRecord(record.allow) ? record.allow : {}
  const difficulty = clampCount(record.difficulty, 1, 5, 1) as GenerateOptions['difficulty']
  return {
    bars: clampCount(record.bars, 1, 8, 1),
    subdivision: record.subdivision === 'eighth' ? 'eighth' : 'sixteenth',
    difficulty,
    chordDensity: unit(record.chordDensity, DEFAULT_GENERATE.chordDensity),
    muteDensity: unit(record.muteDensity, DEFAULT_GENERATE.muteDensity),
    restDensity: unit(record.restDensity, DEFAULT_GENERATE.restDensity),
    accentDensity: unit(record.accentDensity, DEFAULT_GENERATE.accentDensity),
    syncopation: unit(record.syncopation, DEFAULT_GENERATE.syncopation),
    allow: {
      chord: allow.chord !== false,
      mute: allow.mute !== false,
      rest: allow.rest !== false,
      sustain: allow.sustain !== false,
    },
    repetition: unit(record.repetition, DEFAULT_GENERATE.repetition),
    complexity: unit(record.complexity, DEFAULT_GENERATE.complexity),
    seed: clampCount(record.seed, 0, 999999, 1),
  }
}

export function normalizeGroove(value: unknown, fallbackId?: string): FunkGroove | null {
  const record = isRecord(value) ? value : null
  if (!record || !Array.isArray(record.bars) || record.bars.length === 0) return null
  const bars = record.bars.slice(0, 8).flatMap((bar) => normalizeBar(bar) ?? [])
  if (!bars.length) return null
  const stage = STAGES.includes(record.stage as FunkStage) ? (record.stage as FunkStage) : 7
  const difficulty = clampCount(record.difficulty, 1, 5, 1) as FunkGroove['difficulty']
  const id = typeof record.id === 'string' && record.id ? record.id : fallbackId || `custom-${Date.now()}`
  return {
    id,
    name: clip(record.name, 'Untitled groove'),
    stage,
    summary: clip(record.summary, 'Custom groove'),
    coaching: clip(record.coaching, 'Play the grid with a steady strumming motion.'),
    bars,
    difficulty,
    tab: typeof record.tab === 'string' ? record.tab.slice(0, 2000) : '',
    collection: clip(record.collection, 'My grooves'),
    custom: record.custom === true || id.startsWith('custom-') || id.startsWith('generated-'),
  }
}

function normalizeBar(value: unknown): FunkBar | null {
  const record = isRecord(value) ? value : null
  if (!record || !Array.isArray(record.cells)) return null
  const cells = record.cells.slice(0, CELLS_PER_BAR).map(normalizeCell)
  while (cells.length < CELLS_PER_BAR) cells.push({ articulation: 'rest', accent: false, locked: false })
  const chordId = CHORD_SHAPES.some((shape) => shape.id === record.chordId) ? String(record.chordId) : 'dom9'
  const root = typeof record.root === 'string' && isRootName(record.root) ? record.root : 'E'
  return { cells, locked: record.locked === true, chordId, root }
}

function normalizeCell(value: unknown): FunkCell {
  const record = isRecord(value) ? value : {}
  const articulation = ARTICULATIONS.includes(record.articulation as Articulation) ? (record.articulation as Articulation) : 'rest'
  const accent = (articulation === 'chord' || articulation === 'mute') && record.accent === true
  return { articulation, accent, locked: record.locked === true }
}

function normalizeSpan(value: unknown): TempoSpan[] {
  const record = isRecord(value) ? value : null
  if (!record) return []
  return [{ bars: Number(record.bars) || 1, bpm: Number(record.bpm) || 60 }]
}

function normalizeProgress(value: unknown): ExerciseProgress {
  const record = isRecord(value) ? value : {}
  return {
    status: MASTERY.includes(record.status as Mastery) ? (record.status as Mastery) : 'learning',
    reps: clampCount(record.reps, 0, 100000, 0),
    bars: clampCount(record.bars, 0, 1000000, 0),
    comfortableBpm: clampBpm(Number(record.comfortableBpm) || 60),
    cleanBpm: clampBpm(Number(record.cleanBpm) || 60),
    favorite: record.favorite === true,
    lastAt: typeof record.lastAt === 'string' ? record.lastAt : '',
  }
}

function normalizeEntry(value: unknown): PracticeEntry | null {
  const record = isRecord(value) ? value : null
  if (!record || typeof record.id !== 'string') return null
  return {
    at: typeof record.at === 'string' ? record.at : new Date().toISOString(),
    id: record.id,
    name: clip(record.name, 'Exercise'),
    bars: clampCount(record.bars, 0, 100000, 0),
    reps: clampCount(record.reps, 0, 100000, 0),
    bpm: clampBpm(Number(record.bpm) || 60),
  }
}

function clip(value: unknown, fallback: string): string {
  if (typeof value !== 'string' || !value.trim()) return fallback
  return value.trim().slice(0, 280)
}

function unit(value: unknown, fallback: number): number {
  const number = Number(value)
  if (!Number.isFinite(number)) return fallback
  return Math.min(1, Math.max(0, number))
}

function clampCount(value: unknown, min: number, max: number, fallback: number): number {
  const number = Number(value)
  if (!Number.isFinite(number)) return fallback
  return Math.min(max, Math.max(min, Math.round(number)))
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
