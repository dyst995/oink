import type { FormulaTone } from '../fretboard-module/theory.ts'
import {
  ARPEGGIO_QUALITIES,
  KEY_OPTIONS,
  arpeggioTones,
  chordSymbol,
  invertTones,
  inversionsFor,
  qualityById,
  type ArpeggioQuality,
  type ArpeggioQualityId,
  type NeckHit,
} from './theory.ts'

export type TrainingKind =
  | 'root'
  | 'quality'
  | 'tone'
  | 'inversion'
  | 'find'
  | 'belongs'
  | 'formula'

export type TrainingQuestion = {
  id: string
  kind: TrainingKind
  prompt: string
  choices: string[]
  answer: string
  explanation: string
  root: string
  qualityId: ArpeggioQualityId
  targetDegree?: string
  hits?: NeckHit[]
}

const KINDS: TrainingKind[] = ['root', 'quality', 'tone', 'inversion', 'find', 'belongs', 'formula']

function pick<T>(items: readonly T[], random: () => number): T {
  return items[Math.floor(random() * items.length)] ?? items[0]
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const copy = [...items]
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1))
    const current = copy[index]
    copy[index] = copy[swap] ?? current
    copy[swap] = current
  }
  return copy
}

function distractors(correct: string, pool: readonly string[], count: number, random: () => number): string[] {
  return shuffle(
    pool.filter((item) => item !== correct),
    random,
  ).slice(0, count)
}

export function makeQuestion(
  random: () => number,
  recentIds: readonly string[],
  findHits: (tones: readonly FormulaTone[]) => NeckHit[],
): TrainingQuestion {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const question = buildQuestion(random, findHits)
    if (!recentIds.includes(question.id)) return question
  }
  return buildQuestion(random, findHits)
}

function buildQuestion(random: () => number, findHits: (tones: readonly FormulaTone[]) => NeckHit[]): TrainingQuestion {
  const kind = pick(KINDS, random)
  const quality = pick(ARPEGGIO_QUALITIES, random)
  const root = pick(KEY_OPTIONS, random)
  const tones = arpeggioTones(root, quality)
  const symbol = chordSymbol(root, quality)
  const names = tones.map((tone) => tone.name)

  if (kind === 'root') {
    const answer = tones[0]?.name ?? root
    return {
      id: `root:${symbol}`,
      kind,
      prompt: `Which note is the root of ${names.join(' – ')}?`,
      choices: shuffle([answer, ...distractors(answer, names, 2, random), pick(KEY_OPTIONS, random)], random).filter(
        (choice, index, list) => list.indexOf(choice) === index,
      ),
      answer,
      explanation: `${symbol} is built from the root ${answer}. The other notes are the third, fifth${tones[3] ? ', and seventh' : ''}.`,
      root,
      qualityId: quality.id,
    }
  }

  if (kind === 'quality') {
    const answer = quality.alias ? `${quality.label} (${quality.alias})` : quality.label
    const pool = ARPEGGIO_QUALITIES.map((item) => (item.alias ? `${item.label} (${item.alias})` : item.label))
    return {
      id: `quality:${symbol}`,
      kind,
      prompt: `${names.join(' – ')} spells which arpeggio?`,
      choices: shuffle([answer, ...distractors(answer, pool, 3, random)], random),
      answer,
      explanation: `${symbol} uses ${quality.formula.replaceAll(' ', ' – ')}. ${quality.alias ? `${quality.alias} is the same structure.` : ''}`.trim(),
      root,
      qualityId: quality.id,
    }
  }

  if (kind === 'tone') {
    const tone = pick(tones.slice(1), random)
    const role = tone.role === 'third' ? 'third' : tone.role === 'fifth' ? 'fifth' : 'seventh'
    return {
      id: `tone:${symbol}:${role}`,
      kind,
      prompt: `In ${symbol}, which note is the ${role}?`,
      choices: shuffle(names, random),
      answer: tone.name,
      explanation: `The ${role} of ${symbol} is ${tone.name}, degree ${tone.degreeLabel}.`,
      root,
      qualityId: quality.id,
      targetDegree: tone.degreeLabel,
    }
  }

  if (kind === 'inversion') {
    const inversion = pick(inversionsFor(quality), random)
    const ordered = invertTones(tones, inversion.id)
    const answer = inversion.label
    return {
      id: `inversion:${symbol}:${inversion.id}`,
      kind,
      prompt: `${ordered.map((tone) => tone.name).join(' – ')} is which inversion of ${symbol}?`,
      choices: inversionsFor(quality).map((item) => item.label),
      answer,
      explanation: `${answer} starts on ${ordered[0]?.name}, the ${ordered[0]?.degreeLabel}. The chord tones are still ${names.join(', ')}.`,
      root,
      qualityId: quality.id,
    }
  }

  if (kind === 'find') {
    const tone = pick(tones, random)
    return {
      id: `find:${symbol}:${tone.degreeLabel}`,
      kind,
      prompt: `Click the ${tone.degreeLabel} of ${symbol} on the fretboard.`,
      choices: [],
      answer: tone.name,
      explanation: `The ${tone.degreeLabel} of ${symbol} is ${tone.name}. Any fret with that note is correct.`,
      root,
      qualityId: quality.id,
      targetDegree: tone.degreeLabel,
      hits: findHits(tones),
    }
  }

  if (kind === 'belongs') {
    const inside = pick(tones, random)
    const outsideName = pick(
      KEY_OPTIONS.filter((name) => !tones.some((tone) => tone.pitchClass === notePitch(name))),
      random,
    )
    const askInside = random() > 0.5
    const shown = askInside ? inside.name : outsideName
    const answer = askInside ? 'Yes' : 'No'
    return {
      id: `belongs:${symbol}:${shown}`,
      kind,
      prompt: `Does ${shown} belong to ${symbol}?`,
      choices: ['Yes', 'No'],
      answer,
      explanation: askInside
        ? `${shown} is the ${inside.degreeLabel} of ${symbol}.`
        : `${shown} is not one of ${names.join(', ')}.`,
      root,
      qualityId: quality.id,
    }
  }

  const answer = quality.alias ? `${quality.label} (${quality.alias})` : quality.label
  const pool = ARPEGGIO_QUALITIES.map((item) => (item.alias ? `${item.label} (${item.alias})` : item.label))
  return {
    id: `formula:${quality.id}`,
    kind: 'formula',
    prompt: `Which arpeggio uses the formula ${quality.formula.replaceAll(' ', ' – ')}?`,
    choices: shuffle([answer, ...distractors(answer, pool, 3, random)], random),
    answer,
    explanation: `${quality.formula.replaceAll(' ', ' – ')} is ${answer}. Half-diminished 7 and minor 7♭5 share 1 – ♭3 – ♭5 – ♭7.`,
    root,
    qualityId: quality.id,
  }
}

function notePitch(name: string): number {
  const tones = arpeggioTones(name, qualityById('major'))
  return tones[0]?.pitchClass ?? 0
}

export function gradeChoice(question: TrainingQuestion, choice: string): boolean {
  return choice === question.answer
}

export function gradeFret(question: TrainingQuestion, noteName: string | null): boolean {
  return Boolean(noteName && noteName === question.answer)
}

export type { ArpeggioQuality }
