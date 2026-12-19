export const SONG_STORAGE_KEY = 'unfret.songs'

export type SongAnalysis = {
  id: string
  title: string
  keyName: string
  form: string
  progression: string
}

export type SongStore = {
  songs: SongAnalysis[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function emptySongStore(): SongStore {
  return { songs: [] }
}

export function normalizeSongStore(value: unknown): SongStore {
  const record = isRecord(value) ? value : {}
  const songs = Array.isArray(record.songs)
    ? record.songs.flatMap((item) => {
        if (!isRecord(item) || typeof item.title !== 'string') return []
        return [
          {
            id: typeof item.id === 'string' ? item.id : item.title,
            title: item.title,
            keyName: typeof item.keyName === 'string' ? item.keyName : 'C',
            form: typeof item.form === 'string' ? item.form : '',
            progression: typeof item.progression === 'string' ? item.progression : '',
          },
        ]
      })
    : []
  return { songs }
}

export function loadSongStore(): SongStore {
  try {
    if (typeof localStorage === 'undefined') return emptySongStore()
    const raw = localStorage.getItem(SONG_STORAGE_KEY)
    if (!raw) return emptySongStore()
    return normalizeSongStore(JSON.parse(raw) as unknown)
  } catch {
    return emptySongStore()
  }
}

export function saveSongStore(store: SongStore) {
  try {
    if (typeof localStorage === 'undefined') return
    localStorage.setItem(SONG_STORAGE_KEY, JSON.stringify(store))
  } catch {
    /* ignore */
  }
}
