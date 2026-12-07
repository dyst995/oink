import { useEffect, useMemo, useRef, useState } from 'react'
import { createRandom, levelBounds, makeMatch, matchingResult, rangeFor } from '../theory/exercises.ts'
import { openFrequency } from '../theory/pitch.ts'
import type { EarSettings } from '../storage.ts'
import type { Trial } from '../theory/stats.ts'
import { Pegs } from './BeatsPanel.tsx'
import { playFrequencies } from './shared.tsx'

export function MatchingPanel({
  memory,
  settings,
  onTrial,
}: {
  memory: boolean
  settings: EarSettings
  onTrial: (trial: Trial) => void
}) {
  const [seed, setSeed] = useState(4)
  const [offset, setOffset] = useState(0)
  const [done, setDone] = useState(false)
  const [delay, setDelay] = useState(memory ? 2 : 0)
  const [heard, setHeard] = useState(false)
  const bounds = levelBounds(settings.level, settings.customMin, settings.customMax, settings.custom)
  const range = rangeFor(settings.range)
  const stringNumber = settings.strings[seed % settings.strings.length] ?? null
  const question = useMemo(
    () => makeMatch(createRandom(seed), range.min, range.max, bounds.min, bounds.max, settings.a4, memory ? stringNumber : null),
    [seed, bounds.min, bounds.max, range.min, range.max, settings.a4, memory, stringNumber],
  )
  const target = question.reference * 2 ** ((question.initialCents + offset) / 1200)
  const wait = useRef<number | null>(null)

  useEffect(() => () => {
    if (wait.current != null) window.clearTimeout(wait.current)
  }, [])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement || event.target instanceof HTMLTextAreaElement) return
      const step = event.shiftKey ? 10 : 1
      if (event.key === 'ArrowUp') {
        event.preventDefault()
        setOffset((value) => Math.min(150, value + step))
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        setOffset((value) => Math.max(-150, value - step))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function hearReference() {
    setHeard(true)
    if (wait.current != null) window.clearTimeout(wait.current)
    playFrequencies([question.reference], { ...settings, timbre: memory ? 'guitar' : settings.timbre })
    if (memory && delay > 0) {
      wait.current = window.setTimeout(() => playFrequencies([target], settings), (settings.duration + delay) * 1000)
    }
  }

  function submit() {
    if (done) return
    setDone(true)
    const result = matchingResult(question.initialCents, offset, settings.tolerance)
    onTrial({
      at: new Date().toISOString(),
      skill: memory ? 'memory' : 'match',
      correct: result.inTune,
      cents: Math.abs(question.initialCents),
      string: question.stringNumber ?? undefined,
      initialError: result.initial,
      finalError: result.finalError,
    })
  }

  return (
    <article className="ear-card">
      <h2>{memory ? 'Pitch memory' : 'Match the pitch'}</h2>
      <p>
        {memory
          ? 'Hear the reference, then match it after the silence. This is short-term pitch memory. It is a different skill from perfect pitch, which would name a note with no reference at all.'
          : 'A reference and a detuned tone are playing. Move the target until they match. In this exercise the starting point is not “in tune”, and the error stays hidden until you submit.'}
      </p>
      {memory ? (
        <label>
          Silence before the target
          <select value={delay} onChange={(event) => setDelay(Number(event.target.value))}>
            <option value={0}>None</option>
            <option value={2}>2 seconds</option>
            <option value={5}>5 seconds</option>
          </select>
        </label>
      ) : null}
      <div className="ear-row">
        <button type="button" className="ear-play" onClick={hearReference}>{memory ? 'Hear the reference' : 'Reference'}</button>
        {memory ? null : <button type="button" onClick={() => playFrequencies([target], settings)}>Target</button>}
        {memory ? null : <button type="button" onClick={() => playFrequencies([question.reference, target], settings, true)}>Both</button>}
        {memory && heard ? <button type="button" onClick={() => playFrequencies([target], settings)}>Play my note</button> : null}
      </div>
      <Pegs offset={offset} blind={!done} onChange={setOffset} />
      <p className="ear-help">Arrow keys nudge the pitch. Hold Shift for a coarse step.</p>
      <button type="button" onClick={submit} disabled={done}>Submit</button>
      {done ? (
        <div className="ear-feedback">
          <p>Started {Math.abs(question.initialCents).toFixed(1)} cents off. Finished {Math.abs(question.initialCents + offset).toFixed(1)} cents off.</p>
          <p>Improvement {(Math.abs(question.initialCents) - Math.abs(question.initialCents + offset)).toFixed(1)} cents. {Math.abs(question.initialCents + offset) <= settings.tolerance ? 'Inside the tolerance.' : 'Outside the tolerance.'}</p>
          {question.stringNumber ? <p>Reference was open string {question.stringNumber} at {openFrequency(question.stringNumber, settings.a4).toFixed(2)} Hz.</p> : null}
          <button type="button" onClick={() => { setDone(false); setOffset(0); setHeard(false); setSeed((value) => value + 1) }}>Next</button>
        </div>
      ) : null}
    </article>
  )
}
