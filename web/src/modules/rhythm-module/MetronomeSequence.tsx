import { beatTicks, clampBpm, slotTicks, SUBDIVISION_PARTS, subdivisionName } from './theory/duration.ts'
import type { RhythmSettings, TransitionPlan } from './theory/spec.ts'
import { type SequenceStep } from './theory/subdivision.ts'

export function SequenceEditor({
  settings,
  activeIndex,
  onChange,
}: {
  settings: RhythmSettings
  activeIndex: number
  onChange: (transition: TransitionPlan) => void
}) {
  const steps = settings.transition.steps
  const beat = beatTicks(settings.signature)

  function commit(next: SequenceStep[]) {
    onChange({ ...settings.transition, steps: next })
  }

  function addStep() {
    if (steps.length >= 16) return
    const last = steps[steps.length - 1]?.parts ?? 1
    const parts = SUBDIVISION_PARTS.find((value) => value !== last && slotTicks(settings.signature, value) !== null) ?? 1
    const bpm = steps[steps.length - 1]?.bpm ?? settings.bpm
    commit([...steps, { parts, bars: 1, bpm }])
  }

  return (
    <div className="rh-sequence">
      <ol className="rh-sequence-list">
        {steps.map((step, index) => {
          const fits = slotTicks(settings.signature, step.parts) !== null
          return (
            <li key={`${index}-${step.parts}`} className={index === activeIndex ? 'rh-sequence-step is-current' : 'rh-sequence-step'}>
              <span className="rh-sequence-index">{index + 1}</span>
              <label className="rh-field">
                <span>Rhythm</span>
                <select
                  value={step.parts}
                  onChange={(event) => {
                    const parts = Number(event.target.value)
                    commit(steps.map((item, itemIndex) => (itemIndex === index ? { ...item, parts } : item)))
                  }}
                >
                  {SUBDIVISION_PARTS.map((parts) => (
                    <option key={parts} value={parts} disabled={slotTicks(settings.signature, parts) === null && parts !== step.parts}>
                      {subdivisionName(parts, beat)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="rh-field rh-sequence-bars">
                <span>Bars</span>
                <input
                  type="number"
                  min={1}
                  max={32}
                  aria-label={`Bars for step ${index + 1}`}
                  value={step.bars}
                  onChange={(event) => {
                    const bars = Math.min(32, Math.max(1, Math.round(Number(event.target.value)) || 1))
                    commit(steps.map((item, itemIndex) => (itemIndex === index ? { ...item, bars } : item)))
                  }}
                />
              </label>
              <label className="rh-field rh-sequence-bpm">
                <span>BPM</span>
                <input
                  type="number"
                  min={20}
                  max={300}
                  aria-label={`BPM for step ${index + 1}`}
                  value={step.bpm ?? settings.bpm}
                  onChange={(event) => {
                    const bpm = clampBpm(Number(event.target.value))
                    commit(steps.map((item, itemIndex) => (itemIndex === index ? { ...item, bpm } : item)))
                  }}
                />
              </label>
              {!fits ? <span className="rh-help">This meter plays the beat for this step.</span> : null}
              <div className="rh-sequence-actions">
                <button type="button" className="rh-btn" disabled={index === 0} onClick={() => {
                  const next = [...steps]
                  const previous = next[index - 1]
                  const current = next[index]
                  if (!previous || !current) return
                  next[index - 1] = current
                  next[index] = previous
                  commit(next)
                }}>Up</button>
                <button type="button" className="rh-btn" disabled={index === steps.length - 1} onClick={() => {
                  const next = [...steps]
                  const current = next[index]
                  const following = next[index + 1]
                  if (!current || !following) return
                  next[index] = following
                  next[index + 1] = current
                  commit(next)
                }}>Down</button>
                <button type="button" className="rh-btn" disabled={steps.length === 1} onClick={() => commit(steps.filter((_, itemIndex) => itemIndex !== index))}>Remove</button>
              </div>
            </li>
          )
        })}
      </ol>
      <button type="button" className="rh-btn" onClick={addStep} disabled={steps.length >= 16}>Add step</button>
    </div>
  )
}
