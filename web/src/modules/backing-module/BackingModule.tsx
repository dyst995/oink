import { useEffect, useState } from 'react'
import { midiChordFromPitchClasses, playMidiNotes, stopPlayback } from '../../audio/play.ts'
import { diatonicChords } from '../../theory/harmony.ts'
import { Button } from '../../ui/Button.tsx'
import { Field } from '../../ui/Field.tsx'
import { CompactMetronome } from '../rhythm-module/index.ts'
import { BACKING_FORMS, backingDegree, type BackingFormId } from './theory.ts'
import '../shared/platform.css'

export function BackingModule() {
  const [keyName, setKeyName] = useState('C')
  const [formId, setFormId] = useState<BackingFormId>('blues')
  const [bpm, setBpm] = useState(80)
  const [playing, setPlaying] = useState(false)
  const [bar, setBar] = useState(0)
  const form = BACKING_FORMS.find((item) => item.id === formId) ?? BACKING_FORMS[0]
  const chords = diatonicChords(keyName, true)
  const current = chords[backingDegree(formId, bar) - 1] ?? chords[0]

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => {
      setBar((value) => value + 1)
    }, (60_000 / bpm) * 4)
    return () => window.clearInterval(timer)
  }, [playing, bpm])

  useEffect(() => {
    if (!playing) return
    playMidiNotes(midiChordFromPitchClasses(current.tones.map((tone) => tone.pitchClass), 48), { together: true, duration: 1.4 })
  }, [playing, current, bar])

  return (
    <section className="platform-page" aria-label="Backing track studio">
      <div className="platform-row">
        <Field label="Key">
          <select value={keyName} onChange={(event) => setKeyName(event.target.value)}>
            {['C', 'G', 'D', 'A', 'E', 'F'].map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </Field>
        <Field label="Form">
          <select value={formId} onChange={(event) => { setFormId(event.target.value as typeof formId); setBar(0) }}>
            {BACKING_FORMS.map((item) => (
              <option key={item.id} value={item.id}>{item.id}</option>
            ))}
          </select>
        </Field>
        <Field label="BPM">
          <input type="number" min={40} max={180} value={bpm} onChange={(event) => setBpm(Number(event.target.value))} />
        </Field>
        <Button
          variant="primary"
          onClick={() => {
            if (playing) {
              stopPlayback()
              setPlaying(false)
            } else {
              setBar(0)
              setPlaying(true)
            }
          }}
        >
          {playing ? 'Stop' : 'Play backing'}
        </Button>
      </div>
      <p>Bar {(bar % form.degrees.length) + 1}: {current.roman} {current.root} {current.quality.label}</p>
      <CompactMetronome bpm={bpm} />
    </section>
  )
}
