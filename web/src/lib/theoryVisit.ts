const KEY = 'unfret.theory-visit'

export type TheoryVisit = {
  id: string
  at: string
}

export function rememberTheoryVisit(id: string) {
  try {
    const value: TheoryVisit = { id, at: new Date().toISOString() }
    localStorage.setItem(KEY, JSON.stringify(value))
  } catch {
    /* ignore */
  }
}

export function lastTheoryVisit(): TheoryVisit | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const value = JSON.parse(raw) as TheoryVisit
    if (!value || typeof value.id !== 'string') return null
    return value
  } catch {
    return null
  }
}
