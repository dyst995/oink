let focused = false
const listeners = new Set<() => void>()

export function getPracticeFocus(): boolean {
  return focused
}

export function setPracticeFocus(value: boolean) {
  if (focused === value) return
  focused = value
  listeners.forEach((listener) => listener())
}

export function subscribePracticeFocus(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
