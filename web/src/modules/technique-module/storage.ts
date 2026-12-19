export const TECHNIQUE_STORAGE_KEY = 'unfret.technique'

export type TechniqueLog = {
  drillId: string
  bpm: number
  reps: number
  at: string
}

export type TechniqueStore = {
  logs: TechniqueLog[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function loadTechniqueStore(): TechniqueStore {
  try {
    if (typeof localStorage === 'undefined') return { logs: [] }
    const raw = localStorage.getItem(TECHNIQUE_STORAGE_KEY)
    if (!raw) return { logs: [] }
    const parsed: unknown = JSON.parse(raw)
    const record = isRecord(parsed) ? parsed : {}
    const logs = Array.isArray(record.logs)
      ? record.logs.flatMap((item) => {
          if (!isRecord(item) || typeof item.drillId !== 'string') return []
          return [{
            drillId: item.drillId,
            bpm: typeof item.bpm === 'number' ? item.bpm : 80,
            reps: typeof item.reps === 'number' ? item.reps : 0,
            at: typeof item.at === 'string' ? item.at : new Date().toISOString(),
          }]
        })
      : []
    return { logs }
  } catch {
    return { logs: [] }
  }
}

export function saveTechniqueStore(store: TechniqueStore) {
  try {
    if (typeof localStorage === 'undefined') return
    localStorage.setItem(TECHNIQUE_STORAGE_KEY, JSON.stringify(store))
  } catch {
    /* ignore */
  }
}
