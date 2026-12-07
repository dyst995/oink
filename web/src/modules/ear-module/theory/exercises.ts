import { mulberry32 } from '../../rhythm-module/theory/generate.ts'
import {
  centsBetween,
  classifyCents,
  detuneFrequency,
  frequencyFromMidi,
  openFrequency,
  type LevelId,
  type TuneClass,
} from './pitch.ts'
import { inTuneGuitar, type VirtualGuitar } from './guitar.ts'

export type RandomFn = () => number

export function randomBetween(random: RandomFn, min: number, max: number): number {
  const low = Math.min(min, max)
  const high = Math.max(min, max)
  return low + random() * (high - low)
}

export function randomInt(random: RandomFn, min: number, max: number): number {
  return Math.floor(randomBetween(random, min, max + 1))
}

export function deviationCents(random: RandomFn, min: number, max: number): number {
  const magnitude = Math.max(1, randomBetween(random, Math.max(1, min), Math.max(min, max)))
  return (random() < 0.5 ? -1 : 1) * magnitude
}

export type HigherLower = {
  first: number
  second: number
  cents: number
  answer: 'higher' | 'lower'
}

export function makeHigherLower(random: RandomFn, midiMin: number, midiMax: number, minCents: number, maxCents: number, a4: number): HigherLower {
  const midi = randomInt(random, midiMin, midiMax)
  const first = frequencyFromMidi(midi, a4)
  const cents = deviationCents(random, minCents, maxCents)
  return { first, second: detuneFrequency(first, cents), cents, answer: cents > 0 ? 'higher' : 'lower' }
}

export type SameDifferent = {
  first: number
  second: number
  cents: number
  answer: 'same' | 'different'
  secondTimbreShift: boolean
}

export function makeSameDifferent(
  random: RandomFn,
  midiMin: number,
  midiMax: number,
  minCents: number,
  maxCents: number,
  a4: number,
  varyTimbre: boolean,
): SameDifferent {
  const midi = randomInt(random, midiMin, midiMax)
  const first = frequencyFromMidi(midi, a4)
  const same = random() < 0.5
  const cents = same ? 0 : deviationCents(random, minCents, maxCents)
  return {
    first,
    second: detuneFrequency(first, cents),
    cents,
    answer: same ? 'same' : 'different',
    secondTimbreShift: varyTimbre && random() < 0.5,
  }
}

export type SharpFlat = {
  reference: number
  target: number
  cents: number
  answer: TuneClass
}

export function makeSharpFlat(
  random: RandomFn,
  midiMin: number,
  midiMax: number,
  minCents: number,
  maxCents: number,
  tolerance: number,
  a4: number,
): SharpFlat {
  const midi = randomInt(random, midiMin, midiMax)
  const reference = frequencyFromMidi(midi, a4)
  const roll = random()
  let cents = 0
  if (roll >= 0.34) {
    const floor = Math.max(minCents, tolerance + 1)
    const magnitude = randomBetween(random, floor, Math.max(floor, maxCents))
    cents = (random() < 0.5 ? -1 : 1) * magnitude
  } else if (tolerance > 0) {
    cents = (random() * 2 - 1) * tolerance * 0.4
  }
  const target = detuneFrequency(reference, cents)
  return { reference, target, cents: centsBetween(target, reference), answer: classifyCents(cents, tolerance) }
}

export function beatFrequency(first: number, second: number): number {
  return Math.abs(first - second)
}

export type BeatPair = { low: number; high: number; beats: number }

export function makeBeatComparison(random: RandomFn, base: number): { slower: BeatPair; faster: BeatPair; fasterFirst: boolean } {
  const slow = 1.5 + random() * 1.5
  const fast = slow + 4 + random() * 4
  const slower = { low: base, high: base + slow, beats: slow }
  const faster = { low: base, high: base + fast, beats: fast }
  const fasterFirst = random() < 0.5
  return { slower, faster, fasterFirst }
}

export function makeBeatPresence(random: RandomFn, base: number): { first: number; second: number; present: boolean; beats: number } {
  const present = random() < 0.5
  const delta = present ? 2 + random() * 8 : 0
  return { first: base, second: base + delta, present, beats: delta }
}

export type MatchChallenge = {
  reference: number
  initialCents: number
  stringNumber: number | null
}

export function makeMatch(
  random: RandomFn,
  midiMin: number,
  midiMax: number,
  minCents: number,
  maxCents: number,
  a4: number,
  stringNumber: number | null,
): MatchChallenge {
  const reference = stringNumber ? openFrequency(stringNumber, a4) : frequencyFromMidi(randomInt(random, midiMin, midiMax), a4)
  return { reference, initialCents: deviationCents(random, minCents, maxCents), stringNumber }
}

export function matchingResult(initialCents: number, adjustment: number, tolerance: number) {
  const finalCents = initialCents + adjustment
  const initial = Math.abs(initialCents)
  const finalError = Math.abs(finalCents)
  return {
    initialCents,
    finalCents,
    initial,
    finalError,
    improvement: initial - finalError,
    inTune: finalError <= tolerance,
  }
}

export function detuneGuitar(random: RandomFn, mode: 'one' | 'many' | 'from-low-e' | 'all', minCents: number, maxCents: number): VirtualGuitar {
  const guitar = inTuneGuitar()
  const targets =
    mode === 'one'
      ? [randomInt(random, 1, 6)]
      : mode === 'from-low-e'
        ? [5, 4, 3, 2, 1]
        : mode === 'many'
          ? [6, 5, 4, 3, 2, 1].filter(() => random() < 0.45).slice(0, 3)
          : [6, 5, 4, 3, 2, 1]
  const chosen = targets.length ? targets : [randomInt(random, 1, 6)]
  if (mode === 'from-low-e') guitar.cents[6] = 0
  for (const string of chosen) guitar.cents[string] = deviationCents(random, minCents, maxCents)
  return guitar
}

export function createRandom(seed: number): RandomFn {
  return mulberry32(seed)
}

export function rangeFor(kind: 'guitar' | 'wide'): { min: number; max: number } {
  return kind === 'guitar' ? { min: 40, max: 64 } : { min: 48, max: 72 }
}

export function levelBounds(level: LevelId, customMin: number, customMax: number, useCustom: boolean): { min: number; max: number } {
  if (useCustom) return { min: Math.max(0, customMin), max: Math.max(customMin, customMax) }
  const table: Record<LevelId, { min: number; max: number }> = {
    beginner: { min: 50, max: 100 },
    easy: { min: 25, max: 50 },
    intermediate: { min: 15, max: 25 },
    challenging: { min: 10, max: 15 },
    advanced: { min: 5, max: 10 },
    precision: { min: 1, max: 5 },
  }
  return table[level]
}
