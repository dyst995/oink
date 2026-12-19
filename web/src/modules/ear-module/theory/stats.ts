import type { LevelId, TuneClass } from './pitch.ts'

export type SkillId =
  | 'higher-lower'
  | 'same-different'
  | 'sharp-flat'
  | 'beats'
  | 'match'
  | 'memory'
  | 'relative'
  | 'detect'
  | 'microphone'
  | 'interval'
  | 'chord'
  | 'scale'
  | 'progression'
  | 'dictation'

export type Trial = {
  at: string
  skill: SkillId
  correct: boolean
  /** Absolute size of the pitch difference in the question, in cents. */
  cents: number
  direction?: TuneClass | 'higher' | 'lower' | 'same' | 'different'
  string?: number
  initialError?: number
  finalError?: number
}

export type SkillStats = {
  attempts: number
  correct: number
  accuracy: number
  byCents: { label: string; attempts: number; accuracy: number }[]
  sharpAccuracy: number | null
  flatAccuracy: number | null
  byString: { string: number; attempts: number; accuracy: number }[]
  averageError: number | null
  medianError: number | null
  averageInitial: number | null
  averageFinal: number | null
  smallestReliable: number | null
  mastered: boolean
}

export function trialStamp(): string {
  return new Date().toISOString()
}

export function median(values: number[]): number {
  if (!values.length) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : ((sorted[mid - 1] ?? 0) + sorted[mid]) / 2
}

export function average(values: number[]): number | null {
  if (!values.length) return null
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

const BUCKETS = [
  { label: '1–5¢', min: 0, max: 5 },
  { label: '5–10¢', min: 5, max: 10 },
  { label: '10–15¢', min: 10, max: 15 },
  { label: '15–25¢', min: 15, max: 25 },
  { label: '25–50¢', min: 25, max: 50 },
  { label: '50–100¢', min: 50, max: 100 },
]

export function summarize(trials: Trial[], level: LevelId): SkillStats {
  const attempts = trials.length
  const correct = trials.filter((trial) => trial.correct).length
  const byCents = BUCKETS.map((bucket) => {
    const group = trials.filter((trial) => trial.cents > bucket.min && trial.cents <= bucket.max)
    return {
      label: bucket.label,
      attempts: group.length,
      accuracy: group.length ? group.filter((trial) => trial.correct).length / group.length : 0,
    }
  }).filter((bucket) => bucket.attempts > 0)
  const sharp = trials.filter((trial) => trial.direction === 'sharp')
  const flat = trials.filter((trial) => trial.direction === 'flat')
  const byString = [6, 5, 4, 3, 2, 1]
    .map((string) => {
      const group = trials.filter((trial) => trial.string === string)
      return { string, attempts: group.length, accuracy: group.length ? group.filter((trial) => trial.correct).length / group.length : 0 }
    })
    .filter((row) => row.attempts > 0)
  const errors = trials.map((trial) => trial.finalError).filter((value): value is number => value != null)
  const initials = trials.map((trial) => trial.initialError).filter((value): value is number => value != null)
  const smallest = byCents
    .filter((bucket) => bucket.attempts >= 8 && bucket.accuracy >= 0.75)
    .map((bucket) => BUCKETS.find((item) => item.label === bucket.label)?.max ?? 100)
  const hardEnough = level === 'advanced' || level === 'precision'
  return {
    attempts,
    correct,
    accuracy: attempts ? correct / attempts : 0,
    byCents,
    sharpAccuracy: sharp.length ? sharp.filter((trial) => trial.correct).length / sharp.length : null,
    flatAccuracy: flat.length ? flat.filter((trial) => trial.correct).length / flat.length : null,
    byString,
    averageError: average(errors),
    medianError: errors.length ? median(errors) : null,
    averageInitial: average(initials),
    averageFinal: average(errors),
    smallestReliable: smallest.length ? Math.min(...smallest) : null,
    mastered: hardEnough && attempts >= 12 && (attempts ? correct / attempts : 0) >= 0.8,
  }
}

export function sessionBars(trials: Trial[]): { day: string; accuracy: number; attempts: number }[] {
  const groups = new Map<string, Trial[]>()
  for (const trial of trials) {
    const day = trial.at.slice(0, 10)
    groups.set(day, [...(groups.get(day) ?? []), trial])
  }
  return [...groups.entries()].slice(-10).map(([day, group]) => ({
    day,
    attempts: group.length,
    accuracy: group.filter((trial) => trial.correct).length / group.length,
  }))
}
