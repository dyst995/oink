import { useEffect, useMemo, useState } from 'react'
import { midiChordFromPitchClasses, playMidiNotes, stopPlayback } from '../../audio/play.ts'
import { parseFormula } from '../../theory/formula.ts'
import { chordTones, qualityById } from '../../theory/harmony.ts'
import { parseKey } from '../../theory/pitch.ts'
import { Button } from '../../ui/Button.tsx'
import { Field } from '../../ui/Field.tsx'
import { Tabs } from '../../ui/Tabs.tsx'
import type { SelectedNote } from '../fretboard-module/NoteInspector.tsx'
import { NeckBoard } from '../shared/NeckBoard.tsx'
import { IMPROV_PROGRESSIONS, improvChord, improvScaleFormula, improvScaleRoot } from './theory.ts'
import '../shared/platform.css'

export function ImprovModule() {
  const [keyName, setKeyName] = useState('C')
  const [progressionId, setProgressionId] = useState<(typeof IMPROV_PROGRESSIONS)[number]['id']>('ii-V-I')
  const [scaleId, setScaleId] = useState<'major' | 'dorian' | 'minor-pentatonic'>('major')
  const [chordIndex, setChordIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [selected, setSelected] = useState<SelectedNote | null>(null)
  const progression = IMPROV_PROGRESSIONS.find((item) => item.id === progressionId) ?? IMPROV_PROGRESSIONS[0]
  const current = improvChord(keyName, progression.id, chordIndex)
  const scaleFormula = improvScaleFormula(scaleId)
  const scaleRoot = improvScaleRoot(scaleId, keyName, current)
  const tones = useMemo(() => parseFormula(scaleFormula, parseKey(scaleRoot)).tones, [scaleFormula, scaleRoot])
  const chordSet = useMemo(() => new Set(current.tones.map((tone) => tone.pitchClass)), [current])

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => {
      setChordIndex((value) => (value + 1) % progression.degrees.length)
    }, 2000)
    return () => window.clearInterval(timer)
  }, [playing, progression.degrees.length])

  useEffect(() => {
    if (!playing) return
    playMidiNotes(midiChordFromPitchClasses(current.tones.map((tone) => tone.pitchClass), 48), { together: true, duration: 1.6 })
  }, [playing, current])

  return (
    <section className="platform-page" aria-label="Improvisation studio">
      <div className="platform-row">
        <Field label="Key">
          <select value={keyName} onChange={(event) => setKeyName(event.target.value)}>
            {['C', 'G', 'D', 'A', 'E', 'F', 'Bb'].map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </Field>
        <Field label="Scale">
          <select value={scaleId} onChange={(event) => setScaleId(event.target.value as typeof scaleId)}>
            <option value="major">Major</option>
            <option value="dorian">Dorian</option>
            <option value="minor-pentatonic">Minor pentatonic</option>
          </select>
        </Field>
        <Button
          variant="primary"
          onClick={() => {
            if (playing) {
              stopPlayback()
              setPlaying(false)
            } else {
              setPlaying(true)
            }
          }}
        >
          {playing ? 'Stop vamp' : 'Play vamp'}
        </Button>
      </div>
      <Tabs label="Progression" value={progressionId} items={IMPROV_PROGRESSIONS} onChange={(value) => { setProgressionId(value); setChordIndex(0) }} />
      <p>
        Current chord: {current.root} {current.quality.label} ({current.roman}). Target chord tones, then connect with the scale.
      </p>
      <NeckBoard tones={tones} selected={selected} onSelect={setSelected} pairNotes={chordSet} />
      <p className="platform-note">
        Challenge: land on {chordTones(current.root, qualityById(current.quality.id))[1]?.name ?? current.root} when {current.roman} arrives.
      </p>
    </section>
  )
}
