/** Equal temperament. A4 is MIDI 69. Octaves follow scientific pitch notation, so C4 is MIDI 60. */

export const DEFAULT_A4 = 440
export const A4_MIDI = 69

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const

export type PitchName = (typeof NAMES)[number]

export function clampA4(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_A4
  return Math.min(466, Math.max(415, Math.round(value * 100) / 100))
}

export function frequencyFromMidi(midi: number, a4 = DEFAULT_A4): number {
  return a4 * 2 ** ((midi - A4_MIDI) / 12)
}

export function midiFromFrequency(frequency: number, a4 = DEFAULT_A4): number {
  return A4_MIDI + 12 * Math.log2(frequency / a4)
}

export function detuneFrequency(frequency: number, cents: number): number {
  return frequency * 2 ** (cents / 1200)
}

export function centsBetween(actual: number, reference: number): number {
  if (actual <= 0 || reference <= 0) return 0
  return 1200 * Math.log2(actual / reference)
}

export function noteName(midi: number): string {
  const rounded = Math.round(midi)
  const pitch = ((rounded % 12) + 12) % 12
  const octave = Math.floor(rounded / 12) - 1
  return `${NAMES[pitch]}${octave}`
}

export function parseScientific(name: string): number | null {
  const match = name.trim().match(/^([A-Ga-g])(#|b)?(-?\d+)$/)
  if (!match) return null
  const letter = match[1].toUpperCase()
  const accidental = match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0
  const octave = Number(match[3])
  const base = NAMES.indexOf(letter as PitchName)
  if (base < 0 || !Number.isFinite(octave)) return null
  return (octave + 1) * 12 + ((base + accidental) % 12 + 12) % 12
}

export type NamedPitch = {
  midi: number
  name: string
  frequency: number
  cents: number
}

/** Nearest equal-tempered note and the signed cent offset of `frequency` from it. */
export function describeFrequency(frequency: number, a4 = DEFAULT_A4): NamedPitch {
  const midi = Math.round(midiFromFrequency(frequency, a4))
  const exact = frequencyFromMidi(midi, a4)
  return { midi, name: noteName(midi), frequency: exact, cents: centsBetween(frequency, exact) }
}

export type TuneClass = 'sharp' | 'flat' | 'in-tune'

export function classifyCents(cents: number, tolerance: number): TuneClass {
  if (Math.abs(cents) <= Math.max(0, tolerance)) return 'in-tune'
  return cents > 0 ? 'sharp' : 'flat'
}

export type LevelId = 'beginner' | 'easy' | 'intermediate' | 'challenging' | 'advanced' | 'precision'

export const LEVELS: { id: LevelId; label: string; min: number; max: number }[] = [
  { id: 'beginner', label: 'Beginner', min: 50, max: 100 },
  { id: 'easy', label: 'Easy', min: 25, max: 50 },
  { id: 'intermediate', label: 'Intermediate', min: 15, max: 25 },
  { id: 'challenging', label: 'Challenging', min: 10, max: 15 },
  { id: 'advanced', label: 'Advanced', min: 5, max: 10 },
  { id: 'precision', label: 'Precision', min: 1, max: 5 },
]

export function levelById(id: LevelId) {
  return LEVELS.find((level) => level.id === id) ?? LEVELS[0]
}

export function stepLevel(id: LevelId, direction: -1 | 1): LevelId {
  const index = LEVELS.findIndex((level) => level.id === id)
  const next = Math.min(LEVELS.length - 1, Math.max(0, index + direction))
  return LEVELS[next]?.id ?? id
}

/**
 * Look at a finished block of answers. One correct answer never moves the level.
 * Call this only when `block.length` is the full window.
 */
export function adaptLevel(id: LevelId, block: boolean[], enabled: boolean): LevelId {
  if (!enabled || block.length < 8) return id
  const recent = block.slice(-8)
  const accuracy = recent.filter(Boolean).length / recent.length
  if (accuracy >= 0.85) return stepLevel(id, 1)
  if (accuracy <= 0.5) return stepLevel(id, -1)
  return id
}

/** Standard guitar, low E first. MIDI numbers match scientific pitch at the configured A4. */
export const GUITAR_OPEN: { number: 1 | 2 | 3 | 4 | 5 | 6; midi: number }[] = [
  { number: 6, midi: 40 },
  { number: 5, midi: 45 },
  { number: 4, midi: 50 },
  { number: 3, midi: 55 },
  { number: 2, midi: 59 },
  { number: 1, midi: 64 },
]

export function openFrequency(stringNumber: number, a4 = DEFAULT_A4): number {
  const string = GUITAR_OPEN.find((item) => item.number === stringNumber) ?? GUITAR_OPEN[0]
  return frequencyFromMidi(string.midi, a4)
}

export function openMidi(stringNumber: number): number {
  return GUITAR_OPEN.find((item) => item.number === stringNumber)?.midi ?? 40
}
