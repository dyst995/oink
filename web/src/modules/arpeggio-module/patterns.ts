import { FRET_COUNT, mod12 } from '../fretboard-module/theory.ts'
import {
  hitsForTones,
  inversionsFor,
  invertTones,
  noteKey,
  type ArpeggioQuality,
  type InversionId,
  type NeckHit,
  type Tuning,
  type TuningString,
} from './theory.ts'
import type { FormulaTone } from '../fretboard-module/theory.ts'

export type PatternKind = 'all' | 'position' | 'string-set' | 'inversion' | 'skip'

export type ArpeggioPattern = {
  id: string
  kind: PatternKind
  label: string
  detail: string
  frets: number[]
  stringNumbers: number[]
  hits: NeckHit[]
  inversion?: InversionId
}

export type StringSet = {
  id: string
  label: string
  stringNumbers: number[]
}

export const STRING_SETS: readonly StringSet[] = [
  { id: 'all', label: 'All strings', stringNumbers: [6, 5, 4, 3, 2, 1] },
  { id: 'eadg', label: 'Strings 6–3', stringNumbers: [6, 5, 4, 3] },
  { id: 'adgb', label: 'Strings 5–2', stringNumbers: [5, 4, 3, 2] },
  { id: 'dgbe', label: 'Strings 4–1', stringNumbers: [4, 3, 2, 1] },
  { id: 'ead', label: 'Strings 6–4', stringNumbers: [6, 5, 4] },
  { id: 'adg', label: 'Strings 5–3', stringNumbers: [5, 4, 3] },
  { id: 'dgb', label: 'Strings 4–2', stringNumbers: [4, 3, 2] },
  { id: 'gbe', label: 'Strings 3–1', stringNumbers: [3, 2, 1] },
]

const CAGED_OFFSETS = [
  { id: 1, delta: -1, caged: 'E' },
  { id: 2, delta: 2, caged: 'D' },
  { id: 3, delta: 4, caged: 'C' },
  { id: 4, delta: -6, caged: 'A' },
  { id: 5, delta: -4, caged: 'G' },
] as const

function windowFrets(start: number, fretMin: number, fretMax: number): number[] {
  const frets: number[] = []
  for (let fret = start; fret < start + 5; fret += 1) {
    if (fret >= fretMin && fret <= fretMax && fret <= FRET_COUNT) frets.push(fret)
  }
  if (start <= 1 && fretMin === 0 && !frets.includes(0) && fretMax >= 0) frets.unshift(0)
  return frets
}

export function positionsFor(
  rootPitchClass: number,
  tuning: Tuning,
  fretMin: number,
  fretMax: number,
): { id: string; label: string; frets: number[]; caged: string | null }[] {
  const low = tuning.strings.find((string) => string.number === 6) ?? tuning.strings[tuning.strings.length - 1]
  const rootOnLow = mod12(rootPitchClass - low.openPitchClass)
  const standardLowE = tuning.id === 'standard' || tuning.id === 'half-down'

  return CAGED_OFFSETS.map((spec) => {
    let start = mod12(rootOnLow + spec.delta)
    if (start === 0 && rootOnLow + spec.delta !== 0) start = 12
    if (start + 4 > FRET_COUNT) start = Math.max(0, FRET_COUNT - 4)
    const frets = windowFrets(start, fretMin, fretMax)
    const caged = standardLowE ? spec.caged : null
    const label = caged
      ? `${caged} shape · frets ${frets[0] ?? start}–${frets[frets.length - 1] ?? start}`
      : `Position ${spec.id} · frets ${frets[0] ?? start}–${frets[frets.length - 1] ?? start}`
    return { id: `pos-${spec.id}`, label, frets, caged }
  }).filter((position) => position.frets.length > 0)
}

function hitsInFrets(hits: readonly NeckHit[], frets: readonly number[], strings: ReadonlySet<number>): NeckHit[] {
  const fretSet = new Set(frets)
  return hits.filter((hit) => fretSet.has(hit.fret) && strings.has(hit.stringNumber))
}

function uniqueToneCount(hits: readonly NeckHit[]): number {
  return new Set(hits.map((hit) => hit.tone.pitchClass)).size
}

function inHand(hit: NeckHit, start: NeckHit): boolean {
  return hit.fret >= start.fret - 1 && hit.fret <= start.fret + 4
}

function inversionCells(
  hits: readonly NeckHit[],
  bass: FormulaTone,
  needed: number,
): NeckHit[][] {
  const cells: NeckHit[][] = []
  const starts = hits.filter((hit) => hit.tone.pitchClass === bass.pitchClass)
  for (const start of starts) {
    const cell: NeckHit[] = [start]
    const seen = new Set<number>([start.tone.pitchClass])
    let previous = start

    for (let stringNumber = start.stringNumber - 1; stringNumber >= 1; stringNumber -= 1) {
      const next = hits
        .filter(
          (hit) =>
            hit.stringNumber === stringNumber &&
            hit.midi > previous.midi &&
            inHand(hit, start) &&
            !seen.has(hit.tone.pitchClass),
        )
        .sort((a, b) => a.midi - b.midi)[0]
      if (!next) continue
      cell.push(next)
      seen.add(next.tone.pitchClass)
      previous = next
      if (seen.size >= needed) break
    }

    if (seen.size < needed) {
      const extras = hits
        .filter((hit) => hit.midi > start.midi && inHand(hit, start) && !cell.includes(hit))
        .sort((a, b) => a.midi - b.midi)
      for (const extra of extras) {
        if (seen.has(extra.tone.pitchClass)) continue
        cell.push(extra)
        seen.add(extra.tone.pitchClass)
        if (seen.size >= needed) break
      }
    }

    if (seen.size >= needed) cells.push(cell.sort((a, b) => a.midi - b.midi))
  }
  return cells
}

export function buildPatterns(options: {
  tones: readonly FormulaTone[]
  quality: ArpeggioQuality
  tuning: Tuning
  fretMin: number
  fretMax: number
  stringNumbers: ReadonlySet<number>
  positionId: string | 'all'
}): ArpeggioPattern[] {
  const { tones, quality, tuning, fretMin, fretMax, stringNumbers, positionId } = options
  const allHits = hitsForTones(tones, tuning.strings, fretMin, fretMax, stringNumbers)
  const positions = positionsFor(tones[0]?.pitchClass ?? 0, tuning, fretMin, fretMax)
  const activePositions = positionId === 'all' ? positions : positions.filter((position) => position.id === positionId)
  const patterns: ArpeggioPattern[] = [
    {
      id: 'all',
      kind: 'all',
      label: 'All chord tones',
      detail: 'Every occurrence of the arpeggio inside the selected fret range and strings.',
      frets: range(fretMin, fretMax),
      stringNumbers: [...stringNumbers],
      hits: allHits,
    },
  ]

  for (const position of activePositions) {
    const positionHits = hitsInFrets(allHits, position.frets, stringNumbers)
    if (positionHits.length === 0) continue
    patterns.push({
      id: position.id,
      kind: 'position',
      label: position.label,
      detail: position.caged
        ? `Chord tones inside the ${position.caged}-shape window. Use it to outline the chord without leaving the position.`
        : 'Chord tones inside this fret window. The same notes repeat an octave higher or lower.',
      frets: position.frets,
      stringNumbers: [...stringNumbers],
      hits: positionHits,
    })

    for (const set of STRING_SETS) {
      if (set.id === 'all') continue
      if (!set.stringNumbers.every((number) => stringNumbers.has(number))) continue
      const setHits = hitsInFrets(allHits, position.frets, new Set(set.stringNumbers))
      if (uniqueToneCount(setHits) < Math.min(3, tones.length)) continue
      patterns.push({
        id: `${position.id}-${set.id}`,
        kind: 'string-set',
        label: `${position.caged ?? position.id} · ${set.label}`,
        detail: `Adjacent-string shape on ${set.label}. Useful for compact chord outlining and short lead phrases.`,
        frets: position.frets,
        stringNumbers: set.stringNumbers,
        hits: setHits,
      })
    }

    const skipSets = [
      { id: 'skip-642', label: 'Strings 6-4-2', numbers: [6, 4, 2] },
      { id: 'skip-531', label: 'Strings 5-3-1', numbers: [5, 3, 1] },
    ]
    for (const skip of skipSets) {
      if (!skip.numbers.every((number) => stringNumbers.has(number))) continue
      const skipHits = hitsInFrets(allHits, position.frets, new Set(skip.numbers))
      if (uniqueToneCount(skipHits) < Math.min(3, tones.length)) continue
      patterns.push({
        id: `${position.id}-${skip.id}`,
        kind: 'skip',
        label: `${position.caged ?? position.id} · ${skip.label}`,
        detail: 'String-skipping shape. The wider interval between strings makes the line sound more open.',
        frets: position.frets,
        stringNumbers: skip.numbers,
        hits: skipHits,
      })
    }

    for (const inversion of inversionsFor(quality)) {
      const ordered = invertTones(tones, inversion.id)
      const bass = ordered[0]
      const cells = inversionCells(positionHits, bass, tones.length)
      cells.slice(0, 2).forEach((cell, index) => {
        patterns.push({
          id: `${position.id}-${inversion.id}-${index}`,
          kind: 'inversion',
          label: `${inversion.label} · ${position.caged ?? 'position'} ${index + 1}`,
          detail: `Lowest note is ${bass.name}, the ${bass.degreeLabel}. The chord is unchanged; only the starting tone and bass change.`,
          frets: position.frets,
          stringNumbers: [...stringNumbers],
          hits: cell,
          inversion: inversion.id,
        })
      })
    }
  }

  return patterns
}

export function patternKeys(pattern: ArpeggioPattern): Set<string> {
  return new Set(pattern.hits.map((hit) => noteKey(hit.stringId, hit.fret)))
}

export function ascendingHits(hits: readonly NeckHit[]): NeckHit[] {
  return [...hits].sort((a, b) => a.midi - b.midi || b.stringNumber - a.stringNumber)
}

function range(min: number, max: number): number[] {
  const values: number[] = []
  for (let fret = min; fret <= max; fret += 1) values.push(fret)
  return values
}

export function inactiveFrets(fretMin: number, fretMax: number): Set<number> {
  const inactive = new Set<number>()
  for (let fret = 0; fret <= FRET_COUNT; fret += 1) {
    if (fret < fretMin || fret > fretMax) inactive.add(fret)
  }
  return inactive
}

export function inactiveStrings(strings: readonly TuningString[], active: ReadonlySet<number>): Set<string> {
  return new Set(strings.filter((string) => !active.has(string.number)).map((string) => string.id))
}
