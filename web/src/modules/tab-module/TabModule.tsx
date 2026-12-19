import { useMemo, useState } from 'react'
import { playMidiNotes } from '../../audio/play.ts'
import { parseFormula } from '../../theory/formula.ts'
import { parseKey, pitchClassAt } from '../../theory/pitch.ts'
import { Button } from '../../ui/Button.tsx'
import { Field } from '../../ui/Field.tsx'
import type { SelectedNote } from '../fretboard-module/NoteInspector.tsx'
import { NeckBoard } from '../shared/NeckBoard.tsx'
import { renderTab, TAB_PHRASE, type TabNote } from './theory.ts'
import '../shared/platform.css'

export function TabModule() {
  const [notes, setNotes] = useState<TabNote[]>(TAB_PHRASE)
  const [selected, setSelected] = useState<SelectedNote | null>(null)
  const tones = useMemo(() => parseFormula('1 2 3 4 5 6 7', parseKey('C')).tones, [])

  return (
    <section className="platform-page" aria-label="TAB and notation trainer">
      <div className="platform-row">
        <Button variant="primary" onClick={() => playMidiNotes(notes.map((note) => note.midi))}>Play phrase</Button>
        <Button onClick={() => setNotes(TAB_PHRASE)}>Reset phrase</Button>
        <Field label="Add fret">
          <span className="platform-note">Tap the neck to append a note.</span>
        </Field>
      </div>
      <NeckBoard
        tones={tones}
        selected={selected}
        onSelect={(note) => {
          setSelected(note)
          const pitchClass = pitchClassAt(note.string.openPitchClass, note.fret)
          const tone = tones.find((item) => item.pitchClass === pitchClass)
          setNotes((current) => [
            ...current,
            {
              stringNumber: note.string.number,
              fret: note.fret,
              midi: note.string.openMidi + note.fret,
              name: tone?.name ?? String(pitchClass),
            },
          ].slice(-12))
        }}
      />
      <pre className="platform-tabline">{renderTab(notes)}</pre>
      <p>Staff names: {notes.map((note) => note.name).join(' ')}</p>
    </section>
  )
}
