import { centsBetween, detuneFrequency, frequencyFromMidi, openMidi } from './pitch.ts'

/** Cents are stored per string. Fretted notes use that same offset plus 100 cents per fret. */
export type VirtualGuitar = {
  /** string number -> cents sharp of equal temperament */
  cents: Record<number, number>
}

export const TUNING_PAIRS: { from: number; fret: number; to: number; label: string }[] = [
  { from: 6, fret: 5, to: 5, label: '5th fret on string 6 matches open string 5' },
  { from: 5, fret: 5, to: 4, label: '5th fret on string 5 matches open string 4' },
  { from: 4, fret: 5, to: 3, label: '5th fret on string 4 matches open string 3' },
  { from: 3, fret: 4, to: 2, label: '4th fret on string 3 matches open string 2' },
  { from: 2, fret: 5, to: 1, label: '5th fret on string 2 matches open string 1' },
]

export function inTuneGuitar(): VirtualGuitar {
  return { cents: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 } }
}

export function stringFrequency(stringNumber: number, fret: number, cents: number, a4: number): number {
  return detuneFrequency(frequencyFromMidi(openMidi(stringNumber), a4), cents + fret * 100)
}

export function guitarFrequency(guitar: VirtualGuitar, stringNumber: number, fret: number, a4: number): number {
  return stringFrequency(stringNumber, fret, guitar.cents[stringNumber] ?? 0, a4)
}

export type ChordId = 'E' | 'A' | 'D' | 'G' | 'C' | 'Am' | 'Em'

/** Fret per string from 6 to 1. -1 is muted. */
export const CHORDS: { id: ChordId; name: string; frets: number[] }[] = [
  { id: 'E', name: 'E major', frets: [0, 2, 2, 1, 0, 0] },
  { id: 'A', name: 'A major', frets: [-1, 0, 2, 2, 2, 0] },
  { id: 'D', name: 'D major', frets: [-1, -1, 0, 2, 3, 2] },
  { id: 'G', name: 'G major', frets: [3, 2, 0, 0, 0, 3] },
  { id: 'C', name: 'C major', frets: [-1, 3, 2, 0, 1, 0] },
  { id: 'Am', name: 'A minor', frets: [-1, 0, 2, 2, 1, 0] },
  { id: 'Em', name: 'E minor', frets: [0, 2, 2, 0, 0, 0] },
]

export function chordNotes(guitar: VirtualGuitar, chordId: ChordId, a4: number): { string: number; fret: number; frequency: number }[] {
  const chord = CHORDS.find((item) => item.id === chordId) ?? CHORDS[0]
  const notes: { string: number; fret: number; frequency: number }[] = []
  chord.frets.forEach((fret, index) => {
    if (fret < 0) return
    const string = 6 - index
    notes.push({ string, fret, frequency: guitarFrequency(guitar, string, fret, a4) })
  })
  return notes
}

export type RiffNote = { string: number; fret: number }

/** Original one-bar phrases. Each one uses more than one string so a detuned string can be heard. */
export const RIFFS: { id: string; name: string; notes: RiffNote[] }[] = [
  {
    id: 'walk',
    name: 'Open-string walk',
    notes: [
      { string: 6, fret: 0 },
      { string: 5, fret: 0 },
      { string: 4, fret: 0 },
      { string: 5, fret: 2 },
    ],
  },
  {
    id: 'high',
    name: 'Top-string answer',
    notes: [
      { string: 3, fret: 0 },
      { string: 2, fret: 0 },
      { string: 1, fret: 0 },
      { string: 2, fret: 0 },
    ],
  },
  {
    id: 'chord-tones',
    name: 'E minor tones',
    notes: [
      { string: 6, fret: 0 },
      { string: 4, fret: 2 },
      { string: 3, fret: 0 },
      { string: 1, fret: 0 },
    ],
  },
]

export function riffFrequencies(guitar: VirtualGuitar, notes: RiffNote[], a4: number): number[] {
  return notes.map((note) => guitarFrequency(guitar, note.string, note.fret, a4))
}

export function stringsOutOfTune(guitar: VirtualGuitar, tolerance: number): number[] {
  return [6, 5, 4, 3, 2, 1].filter((string) => Math.abs(guitar.cents[string] ?? 0) > tolerance)
}

export function pairMatches(guitar: VirtualGuitar, pair: (typeof TUNING_PAIRS)[number], a4: number): number {
  const reference = guitarFrequency(guitar, pair.from, pair.fret, a4)
  const target = guitarFrequency(guitar, pair.to, 0, a4)
  return centsBetween(target, reference)
}
