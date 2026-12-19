import { clampA4, LEVELS, type LevelId } from './theory/pitch.ts'
import type { Timbre } from './audio/tones.ts'
import type { SkillId, Trial } from './theory/stats.ts'

export const EAR_STORAGE_KEY = 'unfret.ear'

export type EarSettings = {
  a4: number
  volume: number
  duration: number
  gap: number
  timbre: Timbre
  varyTimbre: boolean
  tolerance: number
  level: LevelId
  custom: boolean
  customMin: number
  customMax: number
  questions: number
  adaptive: boolean
  range: 'guitar' | 'wide'
  simultaneous: boolean
  replay: boolean
  feedback: 'immediate' | 'end'
  strings: number[]
}

export type EarStore = {
  settings: EarSettings
  trials: Trial[]
  /** Answers since the last adaptive check, per skill. */
  streak: Partial<Record<SkillId, boolean[]>>
  /** Adaptive level for each skill. An empty entry follows the manual setting. */
  levels: Partial<Record<SkillId, LevelId>>
}

export const DEFAULT_SETTINGS: EarSettings = {
  a4: 440,
  volume: 0.45,
  duration: 0.85,
  gap: 0.4,
  timbre: 'sine',
  varyTimbre: false,
  tolerance: 5,
  level: 'beginner',
  custom: false,
  customMin: 40,
  customMax: 70,
  questions: 10,
  adaptive: true,
  range: 'guitar',
  simultaneous: false,
  replay: true,
  feedback: 'immediate',
  strings: [6, 5, 4, 3, 2, 1],
}

export function loadEarStore(): EarStore {
  try {
    if (typeof localStorage === 'undefined') return emptyStore()
    const raw = localStorage.getItem(EAR_STORAGE_KEY)
    if (!raw) return emptyStore()
    return normalizeStore(JSON.parse(raw) as unknown)
  } catch {
    return emptyStore()
  }
}

export function saveEarStore(store: EarStore) {
  try {
    if (typeof localStorage === 'undefined') return
    localStorage.setItem(EAR_STORAGE_KEY, JSON.stringify(store))
  } catch {
    /* ignore full or private storage */
  }
}

export function emptyStore(): EarStore {
  return { settings: DEFAULT_SETTINGS, trials: [], streak: {}, levels: {} }
}

export function normalizeStore(value: unknown): EarStore {
  const record = isRecord(value) ? value : {}
  return {
    settings: normalizeSettings(record.settings),
    trials: Array.isArray(record.trials) ? record.trials.flatMap((item) => normalizeTrial(item) ?? []).slice(-400) : [],
    streak: normalizeStreak(record.streak),
    levels: normalizeLevels(record.levels),
  }
}

function normalizeSettings(value: unknown): EarSettings {
  const record = isRecord(value) ? value : {}
  const level = LEVELS.some((item) => item.id === record.level) ? (record.level as LevelId) : 'beginner'
  const timbre = record.timbre === 'triangle' || record.timbre === 'guitar' ? record.timbre : 'sine'
  const strings = Array.isArray(record.strings)
    ? record.strings.map(Number).filter((item) => item >= 1 && item <= 6)
    : DEFAULT_SETTINGS.strings
  return {
    a4: clampA4(Number(record.a4) || 440),
    volume: unit(record.volume, 0.45),
    duration: clamp(record.duration, 0.3, 3, 0.85),
    gap: clamp(record.gap, 0, 3, 0.4),
    timbre,
    varyTimbre: record.varyTimbre === true,
    tolerance: clamp(record.tolerance, 0, 50, 5),
    level,
    custom: record.custom === true,
    customMin: clamp(record.customMin, 0, 200, 40),
    customMax: clamp(record.customMax, 1, 200, 70),
    questions: clamp(record.questions, 0, 50, 10),
    adaptive: record.adaptive !== false,
    range: record.range === 'wide' ? 'wide' : 'guitar',
    simultaneous: record.simultaneous === true,
    replay: record.replay !== false,
    feedback: record.feedback === 'end' ? 'end' : 'immediate',
    strings: strings.length ? strings : DEFAULT_SETTINGS.strings,
  }
}

const SKILLS: SkillId[] = ['higher-lower', 'same-different', 'sharp-flat', 'beats', 'match', 'memory', 'relative', 'detect', 'microphone', 'interval', 'chord', 'scale', 'progression', 'dictation']

function normalizeTrial(value: unknown): Trial | null {
  const record = isRecord(value) ? value : null
  if (!record || !SKILLS.includes(record.skill as SkillId) || typeof record.correct !== 'boolean') return null
  return {
    at: typeof record.at === 'string' ? record.at : new Date().toISOString(),
    skill: record.skill as SkillId,
    correct: record.correct,
    cents: clamp(record.cents, 0, 300, 0),
    direction: typeof record.direction === 'string' ? (record.direction as Trial['direction']) : undefined,
    string: record.string == null ? undefined : clamp(record.string, 1, 6, 6),
    initialError: record.initialError == null ? undefined : clamp(record.initialError, 0, 300, 0),
    finalError: record.finalError == null ? undefined : clamp(record.finalError, 0, 300, 0),
  }
}

function normalizeLevels(value: unknown): EarStore['levels'] {
  if (!isRecord(value)) return {}
  const levels: EarStore['levels'] = {}
  for (const skill of SKILLS) {
    if (LEVELS.some((item) => item.id === value[skill])) levels[skill] = value[skill] as LevelId
  }
  return levels
}

function normalizeStreak(value: unknown): EarStore['streak'] {
  if (!isRecord(value)) return {}
  const streak: EarStore['streak'] = {}
  for (const skill of SKILLS) {
    if (!Array.isArray(value[skill])) continue
    streak[skill] = value[skill].filter((item) => typeof item === 'boolean').slice(-8)
  }
  return streak
}

function unit(value: unknown, fallback: number): number {
  const number = Number(value)
  if (!Number.isFinite(number)) return fallback
  return Math.min(1, Math.max(0, number))
}

function clamp(value: unknown, min: number, max: number, fallback: number): number {
  const number = Number(value)
  if (!Number.isFinite(number)) return fallback
  return Math.min(max, Math.max(min, number))
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
