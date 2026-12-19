export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const

export const LETTER_PITCH = [0, 2, 4, 5, 7, 9, 11] as const

export type ParsedKey = {
  name: string
  letter: (typeof LETTERS)[number]
  letterIndex: number
  accidental: number
  pitchClass: number
}

export type GuitarString = {
  id: string
  label: string
  /** Display string number: 1 = high e, 6 = low E */
  number: number
  openPitchClass: number
  openMidi: number
}

/** High string first, the view looking down at a guitar in standard tuning. */
export const GUITAR_STRINGS: readonly GuitarString[] = [
  { id: '1', label: 'e', number: 1, openPitchClass: 4, openMidi: 64 },
  { id: '2', label: 'B', number: 2, openPitchClass: 11, openMidi: 59 },
  { id: '3', label: 'G', number: 3, openPitchClass: 7, openMidi: 55 },
  { id: '4', label: 'D', number: 4, openPitchClass: 2, openMidi: 50 },
  { id: '5', label: 'A', number: 5, openPitchClass: 9, openMidi: 45 },
  { id: '6', label: 'E', number: 6, openPitchClass: 4, openMidi: 40 },
]

/** Standard tuning MIDI pitches, low E → high e. */
export const OPEN_MIDI = [40, 45, 50, 55, 59, 64] as const

export function mod12(value: number): number {
  return ((value % 12) + 12) % 12
}

export function mod7(value: number): number {
  return ((value % 7) + 7) % 7
}

export function accidentalGlyph(amount: number): string {
  if (amount === 0) return ''
  if (amount > 0) return '♯'.repeat(amount)
  return '♭'.repeat(-amount)
}

export function pitchClassAt(openPitchClass: number, fret: number): number {
  return mod12(openPitchClass + fret)
}

export function midiAt(openMidi: number, fret: number): number {
  return openMidi + fret
}

export function guitarString(number: number): GuitarString {
  const found = GUITAR_STRINGS.find((string) => string.number === number)
  if (!found) throw new Error(`Unknown guitar string: ${number}`)
  return found
}

export function parseKey(input: string): ParsedKey {
  const normalized = input.trim().replace(/♭/g, 'b').replace(/♯/g, '#')
  const match = normalized.match(/^([A-Ga-g])(bb|##|b|#)?$/)
  if (!match) {
    throw new Error('Use a key like C, F#, or Bb.')
  }

  const letter = match[1].toUpperCase() as ParsedKey['letter']
  const accidentalToken = match[2] ?? ''
  const accidental =
    accidentalToken === 'bb'
      ? -2
      : accidentalToken === 'b'
        ? -1
        : accidentalToken === '#'
          ? 1
          : accidentalToken === '##'
            ? 2
            : 0
  const letterIndex = LETTERS.indexOf(letter)

  return {
    name: letter + accidentalGlyph(accidental),
    letter,
    letterIndex,
    accidental,
    pitchClass: mod12(LETTER_PITCH[letterIndex] + accidental),
  }
}

export function spellFromRoot(root: ParsedKey, degree: number, semitones: number): string {
  const letterIndex = mod7(root.letterIndex + ((degree - 1) % 7))
  const letter = LETTERS[letterIndex]
  let diff = mod12(root.pitchClass + semitones) - LETTER_PITCH[letterIndex]
  if (diff > 6) diff -= 12
  if (diff < -6) diff += 12
  return letter + accidentalGlyph(diff)
}
