import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { KEY_OPTIONS } from '../../theory/formula.ts'
import { INTERVAL_CHOICES, crossStringPairs, intervalHits, intervalSemitones, intervalTones, sameStringPairs } from '../../theory/intervals.ts'
import { Field } from '../../ui/Field.tsx'
import { HearButton } from '../../ui/HearButton.tsx'
import { Panel } from '../../ui/Panel.tsx'
import type { SelectedNote } from '../fretboard-module/NoteInspector.tsx'
import { NeckBoard } from '../shared/NeckBoard.tsx'
import '../shared/platform.css'

export function IntervalModule() {
  const [root, setRoot] = useState('C')
  const [intervalId, setIntervalId] = useState<(typeof INTERVAL_CHOICES)[number]['id']>('M3')
  const [selected, setSelected] = useState<SelectedNote | null>(null)
  const choice = INTERVAL_CHOICES.find((item) => item.id === intervalId) ?? INTERVAL_CHOICES[3]
  const tones = useMemo(() => intervalTones(root, choice.formula), [root, choice.formula])
  const hits = useMemo(() => intervalHits(tones), [tones])
  const size = intervalSemitones(tones)
  const same = sameStringPairs(hits, size)
  const cross = crossStringPairs(hits, size)

  return (
    <section className="platform-page" aria-label="Interval explorer">
      <div className="platform-row">
        <Field label="Root">
          <select value={root} onChange={(event) => setRoot(event.target.value)}>
            {KEY_OPTIONS.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </Field>
        <Field label="Interval">
          <select value={intervalId} onChange={(event) => setIntervalId(event.target.value as typeof intervalId)}>
            {INTERVAL_CHOICES.map((item) => (
              <option key={item.id} value={item.id}>{item.label}</option>
            ))}
          </select>
        </Field>
        <HearButton pitchClasses={tones.map((tone) => tone.pitchClass)} label="Hear interval" />
        <Link className="ui-btn" to="/ear?skill=interval">Practice hearing</Link>
      </div>
      <NeckBoard tones={tones} selected={selected} onSelect={setSelected} />
      <Panel label="Same-string shapes">
        <p>{same.map((pair) => `${pair.from.name} fret ${pair.from.fret} to ${pair.to.name} fret ${pair.to.fret} on string ${pair.from.stringNumber}`).join('; ') || 'No same-string pair in this window.'}</p>
      </Panel>
      <Panel label="Cross-string shapes">
        <p>{cross.slice(0, 6).map((pair) => `${pair.from.name} string ${pair.from.stringNumber} to ${pair.to.name} string ${pair.to.stringNumber}`).join('; ') || 'No adjacent-string pair in this window.'}</p>
      </Panel>
    </section>
  )
}
