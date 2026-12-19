import { lastTheoryVisit } from '../lib/theoryVisit.ts'
import { loadEarStore } from '../modules/ear-module/storage.ts'
import { CATALOG } from '../modules/funk-module/theory/catalog.ts'
import { loadFunkStore, type FunkStore } from '../modules/funk-module/storage.ts'
import { isTheoryTopicOpenable } from '../modules/theory-module/openTopics.ts'
import { THEORY_TOPICS, getTopic } from '../modules/theory-module/topics.ts'
import { loadPracticeStore } from './storage.ts'

export type ProgressSnapshot = {
  lessonTitle: string
  lessonStage: string
  lessonTo: string
  lessonCount: number
  earAccuracy: string | null
  earTrials: number
  funkRecent: { id: string; name: string; bpm: number }[]
  favorites: { id: string; name: string }[]
  cleanBpms: { name: string; bpm: number }[]
  routineTitle: string | null
  routineDone: number
  routineTotal: number
}

function grooveName(store: FunkStore, id: string, fallback: string): string {
  return store.custom.find((item) => item.id === id)?.name ?? CATALOG.find((item) => item.id === id)?.name ?? fallback
}

export function readProgress(): ProgressSnapshot {
  const openable = THEORY_TOPICS.filter((topic) => isTheoryTopicOpenable(topic.id))
  const visit = lastTheoryVisit()
  const topic = (visit ? getTopic(visit.id) : undefined) ?? openable[0]
  const funk = loadFunkStore()
  const ear = loadEarStore()
  const trials = ear.trials
  const correct = trials.filter((trial) => trial.correct).length
  const practice = loadPracticeStore()
  const routine = practice.routines.find((item) => item.id === practice.activeRoutineId) ?? practice.routines[0] ?? null

  return {
    lessonTitle: topic?.title ?? 'Theory curriculum',
    lessonStage: topic?.unit ?? 'Curriculum',
    lessonTo: topic ? `/theory/${topic.id}` : '/theory',
    lessonCount: openable.length,
    earAccuracy: trials.length > 0 ? `${Math.round((correct / trials.length) * 100)}%` : null,
    earTrials: trials.length,
    funkRecent: [...funk.history].reverse().slice(0, 4).map((entry) => ({ id: entry.id, name: entry.name, bpm: entry.bpm })),
    favorites: Object.entries(funk.progress)
      .filter(([, progress]) => progress.favorite)
      .slice(0, 6)
      .map(([id]) => ({ id, name: grooveName(funk, id, id) })),
    cleanBpms: Object.entries(funk.progress)
      .filter(([, progress]) => progress.cleanBpm > 0)
      .slice(0, 4)
      .map(([id, progress]) => ({ name: grooveName(funk, id, id), bpm: progress.cleanBpm })),
    routineTitle: routine?.title ?? null,
    routineDone: routine ? routine.items.filter((item) => item.done).length : 0,
    routineTotal: routine?.items.length ?? 0,
  }
}
