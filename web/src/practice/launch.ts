import { exerciseById } from './exercise.ts'
import type { RoutineItem } from './storage.ts'

export function launchRoute(item: RoutineItem): string {
  const exercise = exerciseById(item.exerciseId)
  const params = new URLSearchParams()
  if (exercise) {
    for (const [key, value] of Object.entries(exercise.config)) {
      params.set(key, String(value))
    }
  }
  if (item.target.bpm != null) params.set('bpm', String(item.target.bpm))
  if (item.target.questions != null) params.set('questions', String(item.target.questions))
  if (item.target.reps != null) params.set('reps', String(item.target.reps))
  const query = params.toString()
  return query ? `${item.route}?${query}` : item.route
}

export function readLaunchParam(search: string, key: string): string | null {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search)
  const value = params.get(key)
  return value && value.length > 0 ? value : null
}
