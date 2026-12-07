export const ROOTS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const

export type RootName = (typeof ROOTS)[number]

/** Low E to high e, in semitone pitch classes. */
const OPEN = [4, 9, 2, 7, 11, 4]

export type ChordShape = {
  id: string
  suffix: string
  family: string
  /** Fret per string from low E to high e. -1 is muted. */
  frets: number[]
  fingers: number[]
  /** String index used to place the root. */
  rootString: number
  /** Fret of the root in `frets`, even when that string is muted. */
  rootFret: number
  blurb: string
}

export type PlacedChord = {
  id: string
  name: string
  family: string
  frets: number[]
  fingers: number[]
  notes: string[]
  root: RootName
  blurb: string
  muted: boolean[]
}

export const CHORD_SHAPES: ChordShape[] = [
  {
    id: 'dom7',
    suffix: '7',
    family: 'Dominant seventh',
    frets: [-1, 7, 6, 7, -1, -1],
    fingers: [0, 2, 1, 3, 0, 0],
    rootString: 1,
    rootFret: 7,
    blurb: 'Root, 3rd, and flat 7. A small shape for chord stabs. E7 sits at x-7-6-7-x-x.',
  },
  {
    id: 'dom9',
    suffix: '9',
    family: 'Dominant ninth',
    frets: [-1, 7, 6, 7, 7, 7],
    fingers: [0, 2, 1, 3, 3, 4],
    rootString: 1,
    rootFret: 7,
    blurb: 'The everyday funk chord. Index on the lower fret, the other fingers one fret higher. E9 is x-7-6-7-7-7. The same shape at the 12th fret is A9.',
  },
  {
    id: 'dom13',
    suffix: '13',
    family: 'Dominant thirteenth',
    frets: [-1, 7, 6, 7, 9, -1],
    fingers: [0, 2, 1, 3, 4, 0],
    rootString: 1,
    rootFret: 7,
    blurb: 'Root, 3rd, flat 7, and 13. Leave the top string quiet. E13 is x-7-6-7-9-x.',
  },
  {
    id: 'min7',
    suffix: 'm7',
    family: 'Minor seventh',
    frets: [5, 7, 5, 5, 5, 5],
    fingers: [1, 3, 1, 1, 1, 1],
    rootString: 0,
    rootFret: 5,
    blurb: 'Barre with the index and add the middle or ring on the A string. Am7 is 5-7-5-5-5-5.',
  },
  {
    id: 'min9',
    suffix: 'm9',
    family: 'Minor ninth',
    frets: [5, 7, 5, 5, 5, 7],
    fingers: [1, 3, 1, 1, 1, 4],
    rootString: 0,
    rootFret: 5,
    blurb: 'The minor seventh shape with the 9th on the top string. Am9 is 5-7-5-5-5-7.',
  },
  {
    id: 'maj7',
    suffix: 'maj7',
    family: 'Major seventh',
    frets: [5, 7, 6, 5, 5, 5],
    fingers: [1, 3, 2, 1, 1, 1],
    rootString: 0,
    rootFret: 5,
    blurb: 'Like the minor seventh, with the 7th raised one fret on the D string. Amaj7 is 5-7-6-5-5-5.',
  },
  {
    id: 'partial',
    suffix: ' partial',
    family: 'Partial triad',
    frets: [-1, -1, 6, 7, -1, -1],
    fingers: [0, 0, 1, 2, 0, 0],
    rootString: 1,
    rootFret: 7,
    blurb: 'Just the 3rd and flat 7, the two notes that make a dominant chord sound like funk. The root can come from the bass. For E, play x-x-6-7-x-x.',
  },
  {
    id: 'octave',
    suffix: ' octave',
    family: 'Octave',
    frets: [-1, 7, -1, 9, -1, -1],
    fingers: [0, 1, 0, 3, 0, 0],
    rootString: 1,
    rootFret: 7,
    blurb: 'Root on the A string, octave on the G string. Mute the D string with the index finger that is fretting the root. E is x-7-x-9-x-x.',
  },
]

export function isRootName(value: string): value is RootName {
  return (ROOTS as readonly string[]).includes(value)
}

export function chordShape(id: string): ChordShape {
  return CHORD_SHAPES.find((shape) => shape.id === id) ?? CHORD_SHAPES[1]
}

export function placeChord(shapeId: string, root: string): PlacedChord {
  const shape = chordShape(shapeId)
  const rootName: RootName = isRootName(root) ? root : 'E'
  const target = ROOTS.indexOf(rootName)
  const open = OPEN[shape.rootString] ?? 0
  let rootFret = (target - open + 12) % 12
  if (rootFret === 0) rootFret = 12
  const delta = rootFret - shape.rootFret
  let frets = shape.frets.map((fret) => (fret < 0 ? -1 : fret + delta))
  if (frets.some((fret) => fret > 14)) {
    const dropped = frets.map((fret) => (fret < 0 ? -1 : fret - 12))
    if (dropped.every((fret) => fret === -1 || fret >= 1)) frets = dropped
  }
  const notes: string[] = []
  frets.forEach((fret, index) => {
    if (fret < 0) return
    const name = ROOTS[(OPEN[index] + fret) % 12] ?? 'E'
    if (!notes.includes(name)) notes.push(name)
  })
  return {
    id: shape.id,
    name: `${rootName}${shape.suffix}`,
    family: shape.family,
    frets,
    fingers: shape.fingers,
    notes,
    root: rootName,
    blurb: shape.blurb,
    muted: frets.map((fret) => fret < 0),
  }
}

export function fretText(frets: number[]): string {
  return frets.map((fret) => (fret < 0 ? 'x' : String(fret))).join('–')
}
