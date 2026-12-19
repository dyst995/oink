import { useMemo, useState } from 'react'
import { midiChordFromPitchClasses, playMidiChords } from '../../audio/play.ts'
import { borrowedChords, circleOfFifths, closelyRelatedKeys, diatonicChords, pivotChord, romanForChord } from '../../theory/harmony.ts'
import { Button } from '../../ui/Button.tsx'
import { Field } from '../../ui/Field.tsx'
import { Panel } from '../../ui/Panel.tsx'
import '../shared/platform.css'

function romanStem(roman: string): string {
  return roman.replace(/maj7|ø7|7/g, '').replace('ø', '°')
}

export function HarmonyModule() {
  const [keyName, setKeyName] = useState('C')
  const [sevenths, setSevenths] = useState(false)
  const [targetKey, setTargetKey] = useState('G')
  const [progression, setProgression] = useState<string[]>(['I', 'vi', 'IV', 'V'])
  const chords = useMemo(() => diatonicChords(keyName, sevenths), [keyName, sevenths])
  const circle = circleOfFifths()
  const related = closelyRelatedKeys(keyName)
  const borrowed = borrowedChords(keyName)

  function playProgression() {
    const voiced = progression.flatMap((roman) => {
      const chord = chords.find((item) => romanStem(item.roman) === romanStem(roman) || item.roman === roman)
      if (!chord) return []
      return [midiChordFromPitchClasses(chord.tones.map((tone) => tone.pitchClass), 48)]
    })
    playMidiChords(voiced, { duration: 0.72, gap: 0.12 })
  }

  return (
    <section className="platform-page" aria-label="Harmony explorer">
      <div className="platform-row">
        <Field label="Key">
          <select
            value={keyName}
            onChange={(event) => {
              const next = event.target.value
              setKeyName(next)
              setTargetKey(closelyRelatedKeys(next)[0]?.key ?? 'G')
            }}
          >
            {circle.map((item) => (
              <option key={item.key} value={item.key}>{item.key}</option>
            ))}
          </select>
        </Field>
        <label>
          <input type="checkbox" checked={sevenths} onChange={(event) => setSevenths(event.target.checked)} /> Sevenths
        </label>
        <Button variant="primary" onClick={playProgression}>Hear progression</Button>
      </div>
      <Panel label="Circle of fifths">
        <p>{circle.map((item) => `${item.key} / ${item.relativeMinor}`).join(' · ')}</p>
      </Panel>
      <Panel label="Diatonic chords">
        <ul className="platform-list">
          {chords.map((chord) => (
            <li key={chord.roman}>
              <Button onClick={() => setProgression((current) => [...current, chord.roman].slice(-8))}>
                {chord.roman} {chord.root}
              </Button>
              <span>{chord.tones.map((tone) => tone.name).join(' ')}</span>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel label="Borrowed chords">
        <p>{borrowed.map((item) => `${item.roman} ${item.name}`).join(' · ')}</p>
        <p className="platform-note">These come from the parallel minor. Use them to darken a major progression, then resolve home.</p>
      </Panel>
      <Panel label="Modulation">
        <div className="platform-row">
          <Field label="Target key">
            <select value={targetKey} onChange={(event) => setTargetKey(event.target.value)}>
              {related.map((item) => (
                <option key={item.key} value={item.key}>{item.label}: {item.key}</option>
              ))}
            </select>
          </Field>
        </div>
        <ul className="platform-list">
          {diatonicChords(keyName).map((chord) => {
            const pivot = pivotChord(keyName, targetKey, chord.roman)
            return (
              <li key={`pivot-${chord.roman}`}>
                <span>{chord.roman} {chord.root}</span>
                <span>{pivot ? `also ${pivot.to} in ${targetKey}` : `not diatonic in ${targetKey}`}</span>
              </li>
            )
          })}
        </ul>
      </Panel>
      <Panel label="Progression builder">
        <p>{progression.join(' – ') || 'Add chords from the diatonic list.'}</p>
        <p>
          {progression
            .map((roman) => {
              const chord = chords.find((item) => item.roman === roman)
              return chord ? romanForChord(keyName, chord.root, chord.quality.id) : roman
            })
            .join(' ')}
        </p>
        <Button onClick={() => setProgression([])}>Clear</Button>
      </Panel>
    </section>
  )
}
