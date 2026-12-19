export const MUSICIANSHIP_STORAGE_KEY = 'unfret.musicianship'

export type MusicianshipStore = {
  done: string[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function normalizeMusicianshipStore(value: unknown): MusicianshipStore {
  const record = isRecord(value) ? value : {}
  const done = Array.isArray(record.done) ? record.done.filter((item): item is string => typeof item === 'string') : []
  return { done }
}

export function loadMusicianshipStore(): MusicianshipStore {
  try {
    if (typeof localStorage === 'undefined') return { done: [] }
    const raw = localStorage.getItem(MUSICIANSHIP_STORAGE_KEY)
    if (!raw) return { done: [] }
    return normalizeMusicianshipStore(JSON.parse(raw) as unknown)
  } catch {
    return { done: [] }
  }
}

export function saveMusicianshipStore(store: MusicianshipStore) {
  try {
    if (typeof localStorage === 'undefined') return
    localStorage.setItem(MUSICIANSHIP_STORAGE_KEY, JSON.stringify(store))
  } catch {
    /* ignore quota or private mode */
  }
}
