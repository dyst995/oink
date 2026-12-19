import type { FormulaTone } from '../fretboard-module/theory.ts'
import { ascendingHits, type ArpeggioPattern } from './patterns.ts'
import { invertTones, inversionsFor, type ArpeggioQuality, type NeckHit } from './theory.ts'

export type PracticePattern = {
  id: string
  group: string
  label: string
  sequence: string[]
  degrees: string[]
  hits: NeckHit[]
  note: string
}

function names(tones: readonly FormulaTone[]): string[] {
  return tones.map((tone) => tone.name)
}

function degrees(tones: readonly FormulaTone[]): string[] {
  return tones.map((tone) => tone.degreeLabel)
}

function permute<T>(items: readonly T[]): T[][] {
  if (items.length <= 1) return [items.slice()]
  const result: T[][] = []
  items.forEach((item, index) => {
    const rest = items.filter((_, itemIndex) => itemIndex !== index)
    for (const tail of permute(rest)) result.push([item, ...tail])
  })
  return result
}

function mapSequence(order: readonly FormulaTone[], hits: readonly NeckHit[]): NeckHit[] {
  const pool = ascendingHits(hits)
  const used = new Set<string>()
  const mapped: NeckHit[] = []
  for (const tone of order) {
    const match = pool.find((hit) => hit.tone.pitchClass === tone.pitchClass && !used.has(`${hit.stringId}:${hit.fret}`))
    if (!match) continue
    used.add(`${match.stringId}:${match.fret}`)
    mapped.push(match)
  }
  return mapped
}

export function buildPracticePatterns(
  tones: readonly FormulaTone[],
  quality: ArpeggioQuality,
  shape: ArpeggioPattern | null,
): PracticePattern[] {
  const hits = shape?.hits ?? []
  const ascending = [...tones]
  const patterns: PracticePattern[] = [
    {
      id: 'asc',
      group: 'Basic',
      label: 'Ascending',
      sequence: names(ascending),
      degrees: degrees(ascending),
      hits: mapSequence(ascending, hits),
      note: 'Play from the root upward. Listen for the third, which tells you whether the chord is major or minor.',
    },
    {
      id: 'desc',
      group: 'Basic',
      label: 'Descending',
      sequence: names([...ascending].reverse()),
      degrees: degrees([...ascending].reverse()),
      hits: mapSequence([...ascending].reverse(), hits),
      note: 'Descending lines often land more clearly when the last note is the root or the third.',
    },
    {
      id: 'both',
      group: 'Basic',
      label: 'Ascending and descending',
      sequence: [...names(ascending), ...names([...ascending].reverse()).slice(1)],
      degrees: [...degrees(ascending), ...degrees([...ascending].reverse()).slice(1)],
      hits: [
        ...mapSequence(ascending, hits),
        ...mapSequence([...ascending].reverse(), hits).slice(1),
      ],
      note: 'Turn around on the highest chord tone, then come back. Keep the pulse even through the turn.',
    },
  ]

  for (const order of permute(tones)) {
    const degreeLabel = order.map((tone) => tone.degreeLabel).join('-')
    patterns.push({
      id: `perm-${degreeLabel}`,
      group: 'Permutations',
      label: degreeLabel,
      sequence: names(order),
      degrees: degrees(order),
      hits: mapSequence(order, hits),
      note: `Start on ${order[0].name} (${order[0].degreeLabel}). The harmony stays the same; the contour changes.`,
    })
  }

  const orderedHits = ascendingHits(hits)
  const byString = new Map<number, NeckHit[]>()
  for (const hit of orderedHits) {
    const list = byString.get(hit.stringNumber) ?? []
    list.push(hit)
    byString.set(hit.stringNumber, list)
  }

  const cross = [...byString.entries()]
    .sort((a, b) => b[0] - a[0])
    .flatMap(([, stringHits]) => stringHits.slice(0, 1))
  if (cross.length >= 3) {
    patterns.push({
      id: 'cross',
      group: 'Guitar patterns',
      label: 'Cross-string',
      sequence: cross.map((hit) => hit.tone.name),
      degrees: cross.map((hit) => hit.tone.degreeLabel),
      hits: cross,
      note: 'One chord tone per string, moving across the neck. This is the usual way an arpeggio sits under the fingers.',
    })
  }

  const skipped = orderedHits.filter((_, index) => index % 2 === 0)
  if (skipped.length >= 3) {
    patterns.push({
      id: 'skip',
      group: 'Guitar patterns',
      label: 'String skipping',
      sequence: skipped.map((hit) => hit.tone.name),
      degrees: skipped.map((hit) => hit.tone.degreeLabel),
      hits: skipped,
      note: 'Skip a string between notes so the leaps stay wide. Keep the left hand quiet on the unused string.',
    })
  }

  const threeOnString = [...byString.values()].find((stringHits) => stringHits.length >= 3)
  if (threeOnString) {
    const slice = threeOnString.slice(0, 3)
    patterns.push({
      id: '3nps',
      group: 'Guitar patterns',
      label: 'Three notes on one string',
      sequence: slice.map((hit) => hit.tone.name),
      degrees: slice.map((hit) => hit.tone.degreeLabel),
      hits: slice,
      note: 'This window has three chord tones on one string, so a three-note grouping is physically available.',
    })
  } else {
    patterns.push({
      id: '3nps-unavailable',
      group: 'Guitar patterns',
      label: 'Three notes per string',
      sequence: names(tones),
      degrees: degrees(tones),
      hits: [],
      note: 'In this shape no single string holds three chord tones. Three-notes-per-string grouping fits better once scale tones fill the gaps; stay with one or two chord tones per string here.',
    })
  }

  const inversionLine = inversionsFor(quality).flatMap((inversion) => invertTones(tones, inversion.id).slice(0, 1))
  patterns.push({
    id: 'connect-inversions',
    group: 'Connections',
    label: 'Connecting inversions',
    sequence: inversionLine.map((tone) => tone.name),
    degrees: inversionLine.map((tone) => tone.degreeLabel),
    hits: mapSequence(inversionLine, hits),
    note: 'Move from each inversion’s bass tone to the next: root, then third, then fifth. The chord stays put while the line climbs.',
  })

  if (orderedHits.length >= 4) {
    const low = orderedHits.slice(0, Math.ceil(orderedHits.length / 2))
    const high = orderedHits.slice(Math.floor(orderedHits.length / 2))
    patterns.push({
      id: 'connect-positions',
      group: 'Connections',
      label: 'Connecting adjacent positions',
      sequence: [...low, ...high].map((hit) => hit.tone.name),
      degrees: [...low, ...high].map((hit) => hit.tone.degreeLabel),
      hits: [...low, ...high],
      note: 'Play the lower half of the shape, then continue into the upper half without restarting on the root.',
    })
  }

  return patterns
}
