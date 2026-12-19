import { useState } from 'react'
import { Fretboard } from '../fretboard-module/Fretboard.tsx'
import type { SelectedNote } from '../fretboard-module/NoteInspector.tsx'
import { arpeggioTones, hitsForTones, qualityById, tuningById, type TuningId } from './theory.ts'
import { gradeChoice, gradeFret, makeQuestion, type TrainingQuestion } from './training.ts'

export function TrainingPanel({ tuningId }: { tuningId: TuningId }) {
  const tuning = tuningById(tuningId)
  const [recent, setRecent] = useState<string[]>([])
  const [question, setQuestion] = useState<TrainingQuestion>(() =>
    makeQuestion(Math.random, [], (tones) => hitsForTones(tones, tuningById('standard').strings, 0, 12)),
  )
  const [feedback, setFeedback] = useState<string | null>(null)
  const [correct, setCorrect] = useState<boolean | null>(null)
  const [selected, setSelected] = useState<SelectedNote | null>(null)
  const tones = arpeggioTones(question.root, qualityById(question.qualityId))

  function nextQuestion() {
    const upcoming = makeQuestion(Math.random, recent, (nextTones) =>
      hitsForTones(nextTones, tuning.strings, 0, 12),
    )
    setRecent((current) => [...current.slice(-8), upcoming.id])
    setQuestion(upcoming)
    setFeedback(null)
    setCorrect(null)
    setSelected(null)
  }

  function answerChoice(choice: string) {
    if (correct !== null) return
    const ok = gradeChoice(question, choice)
    setCorrect(ok)
    setFeedback(ok ? `Correct. ${question.explanation}` : `Not quite. ${question.explanation}`)
  }

  function answerFret(note: SelectedNote) {
    setSelected(note)
    if (question.kind !== 'find' || correct !== null) return
    const ok = gradeFret(question, note.tone?.name ?? null)
    setCorrect(ok)
    setFeedback(
      ok
        ? `Correct. ${question.explanation}`
        : `That fret is ${note.tone?.name ?? 'not a chord tone'}. ${question.explanation}`,
    )
  }

  return (
    <div className="arp-training">
      <p className="arp-prompt">{question.prompt}</p>
      {question.kind === 'find' ? (
        <Fretboard
          tones={tones}
          labelMode="notes"
          showRoots
          showLabels
          showFretNumbers
          showNonPattern={false}
          showShapes={false}
          shapes={[]}
          focusMode="all"
          focusDegree=""
          focusInterval={0}
          pairNotes={null}
          selected={selected}
          onSelect={answerFret}
          strings={tuning.strings}
        />
      ) : (
        <div className="arp-choices">
          {question.choices.map((choice) => (
            <button key={choice} type="button" onClick={() => answerChoice(choice)} disabled={correct !== null}>
              {choice}
            </button>
          ))}
        </div>
      )}
      {feedback ? <p className={correct ? 'arp-feedback is-correct' : 'arp-feedback is-wrong'}>{feedback}</p> : null}
      <button type="button" className="arp-next" onClick={nextQuestion}>
        {correct === null ? 'Skip' : 'Next question'}
      </button>
    </div>
  )
}
