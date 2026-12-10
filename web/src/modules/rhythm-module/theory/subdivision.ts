import { barTicks, beatTicks, beatsPerBar, clampBpm, subdivisionName, type TimeSignature } from './duration.ts'
import { intervalBeats, type SubdivisionInterval } from './grid.ts'
import { mulberry32 } from './generate.ts'

const ALLOWED_PARTS = [1, 2, 3, 4, 5, 6, 8]

export type SequenceStep = {
  parts: number
  bars: number
  /** Tempo for these bars. Omitted steps use the metronome's main BPM. */
  bpm?: number
}

export type SequencePlace = {
  index: number
  parts: number
  bars: number
  /** 0-based bar inside the current step. Stays 0 during the count-in. */
  barInStep: number
  /** True once a fixed sequence has finished and the last step is held. */
  holding: boolean
  /** The subdivision that plays next, when the sequence still changes. */
  nextParts: number | null
  /** Bars until that change, counting the bar that is playing now. */
  barsUntilChange: number | null
  /** Tempo for the bar that is playing, when the step specifies one. */
  bpm?: number
}

export type SubdivisionClock = {
  partsAtTick: (tick: number) => number
  upcoming: (tick: number) => { parts: number; ticksLeft: number } | null
  releaseAfter: (tick: number) => void
  setManualIndex: (index: number) => void
  reset: () => void
}

export function createSubdivisionClock(input: {
  signature: TimeSignature
  sequence: number[]
  random: boolean
  choices: number[]
  interval: SubdivisionInterval
  countInBars: number
  manual: boolean
  seed: number
}): SubdivisionClock {
  const beat = beatTicks(input.signature)
  const beats = beatsPerBar(input.signature)
  const stepBeats = intervalBeats(input.interval, beats)
  const sequence = input.sequence.length ? input.sequence : input.choices
  const latched = new Map<number, number>()
  const steps = new Map<number, number>()
  let manualIndex = 0

  function partsForStep(step: number): number {
    if (!input.random) return sequence[step % sequence.length] ?? sequence[0] ?? 1
    const cached = steps.get(step)
    if (cached) return cached
    const choices = input.choices.length ? input.choices : sequence
    let previous: number | undefined
    for (let index = 0; index <= step; index += 1) {
      const stored = steps.get(index)
      if (stored) {
        previous = stored
        continue
      }
      const rng = mulberry32((input.seed + index * 9973) >>> 0)
      let pick = choices[Math.floor(rng() * choices.length)] ?? 1
      if (previous !== undefined && pick === previous && choices.length > 1) {
        const choiceIndex = choices.indexOf(pick)
        pick = choices[(choiceIndex + 1) % choices.length] ?? pick
      }
      steps.set(index, pick)
      previous = pick
    }
    return steps.get(step) ?? 1
  }

  function beatIndex(tick: number): number {
    return Math.floor(Math.max(0, tick) / beat)
  }

  function partsForBeat(beatNumber: number): number {
    const cached = latched.get(beatNumber)
    if (cached) return cached
    const countInBeats = input.countInBars * beats
    const playBeat = Math.max(0, beatNumber - countInBeats)
    const step = input.manual ? manualIndex : Math.floor(playBeat / stepBeats)
    const parts = input.manual ? (sequence[step % sequence.length] ?? 1) : partsForStep(step)
    const safe = beat % parts === 0 ? parts : 1
    latched.set(beatNumber, safe)
    return safe
  }

  return {
    partsAtTick(tick: number) {
      return partsForBeat(beatIndex(tick))
    },
    upcoming(tick: number) {
      const beatNumber = beatIndex(tick)
      const countInBeats = input.countInBars * beats
      const playBeat = Math.max(0, beatNumber - countInBeats)
      const step = input.manual ? manualIndex : Math.floor(playBeat / stepBeats)
      const current = partsForBeat(beatNumber)
      const next = input.manual
        ? (sequence[(manualIndex + 1) % sequence.length] ?? current)
        : partsForStep(step + 1)
      if (!input.random && next === current && sequence.length < 2) return null
      if (input.manual) return { parts: next, ticksLeft: -1 }
      const into = playBeat % stepBeats
      const ticksLeft = (stepBeats - into) * beat - (tick % beat)
      return { parts: next, ticksLeft }
    },
    releaseAfter(tick: number) {
      const beatNumber = beatIndex(tick)
      for (const key of latched.keys()) {
        if (key > beatNumber) latched.delete(key)
      }
    },
    setManualIndex(index: number) {
      manualIndex = index
    },
    reset() {
      latched.clear()
      steps.clear()
    },
  }
}

export function sanitizeSteps(steps: SequenceStep[], beatSize?: number): SequenceStep[] {
  const clean: SequenceStep[] = []
  for (const step of steps) {
    if (clean.length >= 16) break
    const rawParts = Number(step?.parts)
    const allowed = ALLOWED_PARTS.includes(rawParts) ? rawParts : 1
    const parts = beatSize && beatSize % allowed !== 0 ? 1 : allowed
    const bars = Math.min(32, Math.max(1, Math.round(Number(step?.bars)) || 1))
    const bpm = Number(step?.bpm)
    clean.push(Number.isFinite(bpm) ? { parts, bars, bpm: clampBpm(bpm) } : { parts, bars })
  }
  return clean.length ? clean : [{ parts: 1, bars: 1 }]
}

export function sequencePlace(steps: SequenceStep[], loop: boolean, playBar: number, beatSize?: number): SequencePlace {
  const list = sanitizeSteps(steps, beatSize)
  if (playBar < 0) return beforeStart(list, playBar)
  const total = list.reduce((sum, step) => sum + step.bars, 0)
  if (!loop && playBar >= total) return holdLast(list)
  return inside(list, loop ? playBar % total : playBar, loop)
}

export function sequenceAtTick(
  signature: TimeSignature,
  steps: SequenceStep[],
  loop: boolean,
  tick: number,
  countInBars: number,
): SequencePlace {
  const beat = beatTicks(signature)
  const beats = Math.max(1, beatsPerBar(signature))
  const bar = Math.floor(Math.max(0, tick) / (beat * beats))
  return sequencePlace(steps, loop, bar - Math.max(0, countInBars), beat)
}

export function subdivisionPlural(parts: number, beatSize: number): string {
  const name = subdivisionName(parts, beatSize)
  if (name === 'Beat') return 'beats'
  return `${name}s`
}

export function describeSequence(signature: TimeSignature, steps: SequenceStep[], loop: boolean, fallbackBpm?: number): string {
  const beat = beatTicks(signature)
  const list = sanitizeSteps(steps, beat)
  const phrase = list
    .map((step) => {
      const rhythm = `${step.bars} ${step.bars === 1 ? 'bar' : 'bars'} of ${subdivisionPlural(step.parts, beat)}`
      const bpm = step.bpm ?? fallbackBpm
      return bpm == null ? rhythm : `${rhythm} at ${bpm} BPM`
    })
    .join(', then ')
  if (loop) return `Repeats: ${phrase}.`
  return `Plays once: ${phrase}. After that, the last note value keeps going.`
}

export function createSequenceClock(input: {
  signature: TimeSignature
  countInBars: number
  readSteps: () => SequenceStep[]
  readLoop: () => boolean
}): SubdivisionClock {
  const beat = beatTicks(input.signature)
  const beats = Math.max(1, beatsPerBar(input.signature))
  const barSize = beat * beats

  function place(tick: number): SequencePlace {
    const bar = Math.floor(Math.max(0, tick) / barSize)
    const playBar = bar - Math.max(0, input.countInBars)
    return sequencePlace(input.readSteps(), input.readLoop(), playBar, beat)
  }

  return {
    partsAtTick(tick: number) {
      return place(tick).parts
    },
    upcoming(tick: number) {
      const here = place(tick)
      if (here.nextParts == null || here.barsUntilChange == null) return null
      const intoBar = Math.max(0, tick) % barSize
      const beatInBar = Math.floor(intoBar / beat)
      const intoBeat = intoBar % beat
      const beatsLeft = (here.barsUntilChange - 1) * beats + (beats - beatInBar)
      return { parts: here.nextParts, ticksLeft: beatsLeft * beat - intoBeat }
    },
    releaseAfter() {},
    setManualIndex() {},
    reset() {},
  }
}

function beforeStart(list: SequenceStep[], playBar: number): SequencePlace {
  const first = list[0] ?? { parts: 1, bars: 1 }
  const changes = list.length > 1
  return {
    index: 0,
    parts: first.parts,
    bars: first.bars,
    barInStep: 0,
    holding: false,
    nextParts: changes ? (list[1]?.parts ?? null) : null,
    barsUntilChange: changes ? first.bars - playBar : null,
    bpm: first.bpm,
  }
}

function holdLast(list: SequenceStep[]): SequencePlace {
  const index = Math.max(0, list.length - 1)
  const last = list[index] ?? { parts: 1, bars: 1 }
  return {
    index,
    parts: last.parts,
    bars: last.bars,
    barInStep: Math.max(0, last.bars - 1),
    holding: true,
    nextParts: null,
    barsUntilChange: null,
    bpm: last.bpm,
  }
}

function inside(list: SequenceStep[], bar: number, loop: boolean): SequencePlace {
  let cursor = 0
  for (let index = 0; index < list.length; index += 1) {
    const step = list[index] ?? { parts: 1, bars: 1 }
    if (bar < cursor + step.bars) {
      const barInStep = bar - cursor
      const hasNext = loop ? list.length > 1 : index < list.length - 1
      const next = list[(index + 1) % list.length]
      return {
        index,
        parts: step.parts,
        bars: step.bars,
        barInStep,
        holding: false,
        nextParts: hasNext ? (next?.parts ?? null) : null,
        barsUntilChange: hasNext ? step.bars - barInStep : null,
        bpm: step.bpm,
      }
    }
    cursor += step.bars
  }
  return holdLast(list)
}

export function subdivisionSummary(signature: TimeSignature, parts: number): string {
  return subdivisionName(parts, beatTicks(signature))
}

export function barLength(signature: TimeSignature): number {
  return barTicks(signature)
}
