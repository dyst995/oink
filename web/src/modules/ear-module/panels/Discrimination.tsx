import { useMemo, useState } from 'react'
import type { Timbre } from '../audio/tones.ts'
import { createRandom, levelBounds, makeHigherLower, makeSameDifferent, makeSharpFlat, rangeFor } from '../theory/exercises.ts'
import { describeFrequency } from '../theory/pitch.ts'
import type { EarSettings } from '../storage.ts'
import { trialStamp, type SkillId, type Trial } from '../theory/stats.ts'
import { playFrequencies } from './shared.tsx'

type Kind = 'higher-lower' | 'same-different' | 'sharp-flat'

const COPY: Record<Kind, { title: string; body: string; skill: SkillId }> = {
  'higher-lower': {
    title: 'Higher or lower',
    body: 'Two notes play in order. Decide whether the second one is higher or lower than the first. Large gaps come first. Smaller ones show up as your recent answers stay accurate.',
    skill: 'higher-lower',
  },
  'same-different': {
    title: 'Same or different',
    body: 'Decide whether the two notes are the same pitch. Some pairs really are identical. Turning on different timbres makes you compare pitch instead of the sound of the same oscillator.',
    skill: 'same-different',
  },
  'sharp-flat': {
    title: 'Sharp, flat, or in tune',
    body: 'The first note is the reference. The second is the one to judge. In tune means it sits inside the tolerance you set. A tolerance of 0 accepts only an exact match.',
    skill: 'sharp-flat',
  },
}

export function Discrimination({
  kind,
  settings,
  onTrial,
  onRestart,
}: {
  kind: Kind
  settings: EarSettings
  onTrial: (trial: Trial) => void
  onRestart: () => void
}) {
  const [seed, setSeed] = useState(1)
  const [picked, setPicked] = useState<string | null>(null)
  const [asked, setAsked] = useState(0)
  const [correctCount, setCorrectCount] = useState(0)
  const [done, setDone] = useState(false)
  const copy = COPY[kind]
  const question = useMemo(() => build(kind, seed, settings), [kind, seed, settings])

  function replay() {
    const timbres: Timbre[] | undefined =
      kind === 'same-different' && question.kind === 'same-different' && question.secondTimbreShift
        ? [settings.timbre, settings.timbre === 'sine' ? 'triangle' : 'sine']
        : undefined
    const together = settings.simultaneous && kind !== 'higher-lower'
    playFrequencies([question.first, question.second], settings, together, timbres)
  }

  function answer(choice: string) {
    if (picked || done) return
    const ok = choice === question.answer
    setPicked(choice)
    setCorrectCount((value) => value + (ok ? 1 : 0))
    onTrial({
      at: trialStamp(),
      skill: copy.skill,
      correct: ok,
      cents: Math.abs(question.cents),
      direction: question.answer,
    })
  }

  function next() {
    const total = asked + 1
    setAsked(total)
    if (settings.questions > 0 && total >= settings.questions) {
      setDone(true)
      return
    }
    setPicked(null)
    setSeed((value) => value + 1)
  }

  const showDetail = picked && settings.feedback === 'immediate'
  const reference = describeFrequency(question.first, settings.a4)
  const target = describeFrequency(question.second, settings.a4)

  return (
    <article className="ear-card">
      <h2>{copy.title}</h2>
      <p>{copy.body}</p>
      <p className="ear-progress">{done ? 'Set complete.' : `Question ${asked + 1}${settings.questions ? ` of ${settings.questions}` : ''}`} · {correctCount} correct</p>
      <div className="ear-row">
        <button type="button" className="ear-play" onClick={replay}>Play</button>
        {settings.replay ? <button type="button" onClick={replay}>Replay</button> : null}
      </div>
      {done ? (
        <div className="ear-feedback">
          <p>{correctCount} of {settings.questions} correct.</p>
          <button type="button" onClick={() => { setAsked(0); setCorrectCount(0); setDone(false); setPicked(null); setSeed((value) => value + 1); onRestart() }}>Start again</button>
        </div>
      ) : (
        <div className="ear-row" role="group" aria-label="Answer">
          {question.choices.map((choice) => (
            <button key={choice.id} type="button" onClick={() => answer(choice.id)} disabled={picked != null} aria-pressed={picked === choice.id}>
              {choice.label}
            </button>
          ))}
          {picked ? <button type="button" onClick={next}>Next</button> : null}
        </div>
      )}
      {picked ? (
        <div className="ear-feedback">
          <p>{picked === question.answer ? 'Correct.' : `The answer was ${labelFor(question.answer)}.`}</p>
          {showDetail ? (
            <p>
              {question.cents > 0 ? 'Sharp' : question.cents < 0 ? 'Flat' : 'No difference'} by {Math.abs(question.cents).toFixed(1)} cents.
              Reference {reference.frequency.toFixed(2)} Hz. Target {target.frequency.toFixed(2)} Hz.
            </p>
          ) : null}
        </div>
      ) : null}
    </article>
  )
}

function labelFor(answer: string): string {
  if (answer === 'in-tune') return 'in tune'
  return answer
}

function build(kind: Kind, seed: number, settings: EarSettings) {
  const random = createRandom(seed + 17)
  const bounds = levelBounds(settings.level, settings.customMin, settings.customMax, settings.custom)
  const range = rangeFor(settings.range)
  if (kind === 'higher-lower') {
    const question = makeHigherLower(random, range.min, range.max, bounds.min, bounds.max, settings.a4)
    return { ...question, kind, choices: [{ id: 'higher', label: 'Higher' }, { id: 'lower', label: 'Lower' }] }
  }
  if (kind === 'same-different') {
    const question = makeSameDifferent(random, range.min, range.max, bounds.min, bounds.max, settings.a4, settings.varyTimbre)
    return { ...question, kind, choices: [{ id: 'same', label: 'Same' }, { id: 'different', label: 'Different' }] }
  }
  const question = makeSharpFlat(random, range.min, range.max, bounds.min, bounds.max, settings.tolerance, settings.a4)
  return {
    ...question,
    kind,
    first: question.reference,
    second: question.target,
    choices: [
      { id: 'sharp', label: 'Sharp' },
      { id: 'flat', label: 'Flat' },
      { id: 'in-tune', label: 'In tune' },
    ],
  }
}
