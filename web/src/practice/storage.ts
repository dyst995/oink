import { EXERCISE_CATALOG, type ExerciseTarget } from './exercise.ts'

export const PRACTICE_STORAGE_KEY = 'unfret.practice'

export type RoutineItem = {
  id: string
  exerciseId: string
  title: string
  route: string
  target: ExerciseTarget
  notes: string
  done: boolean
  lastBpm: number | null
}

export type Routine = {
  id: string
  title: string
  items: RoutineItem[]
}

export type PracticeStore = {
  routines: Routine[]
  activeRoutineId: string | null
  history: { at: string; routineId: string; title: string }[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function asTarget(value: unknown): ExerciseTarget {
  const record = isRecord(value) ? value : {}
  return {
    reps: typeof record.reps === 'number' ? record.reps : undefined,
    bpm: typeof record.bpm === 'number' ? record.bpm : undefined,
    questions: typeof record.questions === 'number' ? record.questions : undefined,
  }
}

function asItem(value: unknown): RoutineItem | null {
  if (!isRecord(value) || typeof value.exerciseId !== 'string' || typeof value.route !== 'string') return null
  return {
    id: typeof value.id === 'string' ? value.id : value.exerciseId,
    exerciseId: value.exerciseId,
    title: typeof value.title === 'string' ? value.title : value.exerciseId,
    route: value.route,
    target: asTarget(value.target),
    notes: typeof value.notes === 'string' ? value.notes : '',
    done: value.done === true,
    lastBpm: typeof value.lastBpm === 'number' ? value.lastBpm : null,
  }
}

function asRoutine(value: unknown): Routine | null {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.title !== 'string') return null
  const items = Array.isArray(value.items) ? value.items.flatMap((item) => asItem(item) ?? []) : []
  return { id: value.id, title: value.title, items }
}

export function templateRoutines(): Routine[] {
  const pick = (ids: string[]) =>
    ids.flatMap((id) => {
      const exercise = EXERCISE_CATALOG.find((item) => item.id === id)
      if (!exercise) return []
      return [
        {
          id: `${exercise.id}-item`,
          exerciseId: exercise.id,
          title: exercise.title,
          route: exercise.route,
          target: exercise.target,
          notes: '',
          done: false,
          lastBpm: exercise.target.bpm ?? null,
        } satisfies RoutineItem,
      ]
    })

  return [
    { id: 'technique-day', title: 'Technique day', items: pick(['technique-alternate', 'arpeggio-cmaj7', 'metro-80']) },
    { id: 'ear-day', title: 'Ear day', items: pick(['ear-higher-lower', 'ear-intervals', 'transcription-short']) },
    { id: 'mixed-day', title: 'Mixed musicianship day', items: pick(['fretboard-c-major', 'ear-intervals', 'funk-muted-eighths', 'transcription-short']) },
  ]
}

export function emptyPracticeStore(): PracticeStore {
  const routines = templateRoutines()
  return { routines, activeRoutineId: routines[2]?.id ?? null, history: [] }
}

export function normalizePracticeStore(value: unknown): PracticeStore {
  const record = isRecord(value) ? value : {}
  const routines = Array.isArray(record.routines) ? record.routines.flatMap((item) => asRoutine(item) ?? []) : []
  const fallback = emptyPracticeStore()
  return {
    routines: routines.length ? routines : fallback.routines,
    activeRoutineId: typeof record.activeRoutineId === 'string' ? record.activeRoutineId : fallback.activeRoutineId,
    history: Array.isArray(record.history)
      ? record.history.flatMap((item) => {
          if (!isRecord(item) || typeof item.routineId !== 'string') return []
          return [{ at: typeof item.at === 'string' ? item.at : new Date().toISOString(), routineId: item.routineId, title: typeof item.title === 'string' ? item.title : item.routineId }]
        })
      : [],
  }
}

export function loadPracticeStore(): PracticeStore {
  try {
    if (typeof localStorage === 'undefined') return emptyPracticeStore()
    const raw = localStorage.getItem(PRACTICE_STORAGE_KEY)
    if (!raw) return emptyPracticeStore()
    return normalizePracticeStore(JSON.parse(raw) as unknown)
  } catch {
    return emptyPracticeStore()
  }
}

export function savePracticeStore(store: PracticeStore) {
  try {
    if (typeof localStorage === 'undefined') return
    localStorage.setItem(PRACTICE_STORAGE_KEY, JSON.stringify(store))
  } catch {
    /* ignore quota or private mode */
  }
}
