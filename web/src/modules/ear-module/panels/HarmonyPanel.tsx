import { useMemo, useState } from 'react'
import { playMidiChords, playMidiNotes } from '../../../audio/play.ts'
import { getToneBench } from '../audio/tones.ts'
import type { EarSettings } from '../storage.ts'
import {
  makeChordQuestion,
  makeDictationQuestion,
  makeIntervalQuestion,
  makeProgressionQuestion,
  makeScaleQuestion,
  type HarmonyQuestion,
} from '../theory/harmonyDrills.ts'
import { trialStamp, type SkillId, type Trial } from '../theory/stats.ts'

type HarmonyKind = 'interval' | 'chord' | 'scale' | 'progression' | 'dictation'

function build(kind: HarmonyKind, seed: number, settings: EarSettings): HarmonyQuestion {
  const random = () => {
    const value = Math.sin(seed * 999 + kind.length) * 10000
    return value - Math.floor(value)
  }
  if (kind === 'interval') return makeIntervalQuestion(random)
  if (kind === 'chord') return makeChordQuestion(random, 60, settings.level !== 'beginner')
  if (kind === 'scale') return makeScaleQuestion(random)
  if (kind === 'progression') return makeProgressionQuestion(random)
  return makeDictationQuestion(random, 60, settings.level === 'beginner' ? 3 : 4)
}

export function HarmonyPanel({
  kind,
  settings,
  onTrial,
}: {
  kind: HarmonyKind
  settings: EarSettings
  onTrial: (trial: Trial) => void
}) {
  const [seed, setSeed] = useState(1)
  const [picked, setPicked] = useState<string | null>(null)
  const [asked, setAsked] = useState(0)
  const [correctCount, setCorrectCount] = useState(0)
  const [done, setDone] = useState(false)
  const question = useMemo(() => build(kind, seed, settings), [kind, seed, settings])

  function play() {
    getToneBench().setVolume(settings.volume)
    if (question.chords && question.chords.length > 0) {
      playMidiChords(question.chords, {
        duration: settings.duration,
        gap: settings.gap,
        timbre: settings.timbre,
      })
      return
    }
    playMidiNotes(question.midi, {
      together: question.together,
      duration: settings.duration,
      gap: settings.gap,
      timbre: settings.timbre,
      strum: false,
    })
  }

  function answer(choice: string) {
    if (picked || done) return
    const ok = choice === question.answer
    setPicked(choice)
    setCorrectCount((value) => value + (ok ? 1 : 0))
    onTrial({
      at: trialStamp(),
      skill: kind,
      correct: ok,
      cents: 0,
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

  return (
    <article className="ear-card">
      <h2>{question.prompt}</h2>
      <p className="ear-progress">
        {done ? 'Set complete.' : `Question ${asked + 1}${settings.questions ? ` of ${settings.questions}` : ''}`} · {correctCount} correct
      </p>
      <div className="ear-row">
        <button type="button" className="ear-play ui-btn ui-btn-primary" onClick={play}>
          Play
        </button>
        {settings.replay ? (
          <button type="button" className="ui-btn" onClick={play}>
            Replay
          </button>
        ) : null}
      </div>
      {done ? (
        <div className="ear-feedback">
          <p>
            {correctCount} of {settings.questions} correct.
          </p>
          <button
            type="button"
            className="ui-btn"
            onClick={() => {
              setAsked(0)
              setCorrectCount(0)
              setDone(false)
              setPicked(null)
              setSeed((value) => value + 1)
            }}
          >
            Start again
          </button>
        </div>
      ) : (
        <div className="ear-row" role="group" aria-label="Answer">
          {question.choices.map((choice) => (
            <button key={choice.id} type="button" className="ui-btn" onClick={() => answer(choice.id)} disabled={picked != null} aria-pressed={picked === choice.id}>
              {choice.label}
            </button>
          ))}
          {picked ? (
            <button type="button" className="ui-btn ui-btn-primary" onClick={next}>
              Next
            </button>
          ) : null}
        </div>
      )}
      {picked ? <p className="ear-feedback">{picked === question.answer ? 'Correct.' : `The answer was ${question.choices.find((choice) => choice.id === question.answer)?.label ?? question.answer}.`}</p> : null}
    </article>
  )
}

export type { HarmonyKind }
export type HarmonySkill = SkillId
