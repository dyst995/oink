export const COMPOSE_STORAGE_KEY = 'unfret.compose'

export type ComposeNote = {
  midi: number
  beats: number
}

export type ComposeStore = {
  title: string
  notes: ComposeNote[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function loadComposeStore(): ComposeStore {
  try {
    if (typeof localStorage === 'undefined') return { title: 'Sketch', notes: [] }
    const raw = localStorage.getItem(COMPOSE_STORAGE_KEY)
    if (!raw) return { title: 'Sketch', notes: [] }
    const parsed: unknown = JSON.parse(raw)
    const record = isRecord(parsed) ? parsed : {}
    const notes = Array.isArray(record.notes)
      ? record.notes.flatMap((item) => {
          if (!isRecord(item) || typeof item.midi !== 'number') return []
          return [{ midi: item.midi, beats: typeof item.beats === 'number' ? item.beats : 1 }]
        })
      : []
    return { title: typeof record.title === 'string' ? record.title : 'Sketch', notes }
  } catch {
    return { title: 'Sketch', notes: [] }
  }
}

export function saveComposeStore(store: ComposeStore) {
  try {
    if (typeof localStorage === 'undefined') return
    localStorage.setItem(COMPOSE_STORAGE_KEY, JSON.stringify(store))
  } catch {
    /* ignore */
  }
}

export function toMusicXml(store: ComposeStore): string {
  const notes = store.notes
    .map((note) => `<note><pitch><step>${['C','C','D','E','E','F','F','G','A','A','B','B'][note.midi % 12]}</step><octave>${Math.floor(note.midi / 12) - 1}</octave></pitch><duration>${note.beats}</duration></note>`)
    .join('')
  return `<?xml version="1.0"?><score-partwise><part id="P1">${notes}</part></score-partwise>`
}
