import { useMemo, useState } from 'react'
import { useLaunchConfig } from '../../practice/useLaunchConfig.ts'
import { playMidiNotes } from '../../audio/play.ts'
import { parseFormula } from '../../theory/formula.ts'
import { parseKey } from '../../theory/pitch.ts'
import { Button } from '../../ui/Button.tsx'
import type { SelectedNote } from '../fretboard-module/NoteInspector.tsx'
import { NeckBoard } from '../shared/NeckBoard.tsx'
import { makeMelody, melodyMatches, rhythmLabel } from './theory.ts'
import '../shared/platform.css'

export function TranscriptionModule() {
  const launch = useLaunchConfig()
  const [length, setLength] = useState(launch.length ? Number(launch.length) : 4)
  const [seed, setSeed] = useState(1)
  const [answer, setAnswer] = useState<number[]>([])
  const [selected, setSelected] = useState<SelectedNote | null>(null)
  const melody = useMemo(() => makeMelody(length, seed), [length, seed])
  const tones = useMemo(() => parseFormula('1 2 3 4 5 6 7', parseKey('C')).tones, [])
  const done = answer.length === melody.length
  const correct = done && melodyMatches(answer, melody)

  return (
    <section className="platform-page" aria-label="Transcription studio">
      <div className="platform-row">
        <Button
          variant="primary"
          onClick={() =>
            playMidiNotes(
              melody.map((note) => note.midi),
              { durations: melody.map((note) => note.beats * 0.45), duration: 0.45 },
            )
          }
        >
          Play phrase
        </Button>
        <Button onClick={() => { setSeed((value) => value + 1); setAnswer([]); setLength((value) => Math.min(8, value + (correct ? 1 : 0))) }}>
          New phrase
        </Button>
      </div>
      <p>Hear the phrase, then tap the same notes on the neck. Current length: {length}.</p>
      {length >= 5 ? <p>Rhythm: {rhythmLabel(melody)}</p> : null}
      <NeckBoard
        tones={tones}
        selected={selected}
        onSelect={(note) => {
          setSelected(note)
          if (answer.length >= melody.length) return
          setAnswer((current) => [...current, note.string.openMidi + note.fret])
        }}
      />
      <p>
        Your notes: {answer.map((midi) => midi % 12).join(' ') || 'none yet'}
      </p>
      {done ? <p>{correct ? 'Matched. The next phrase can grow by one note.' : 'Not the same pitch classes. Play the phrase again and retry.'}</p> : null}
      {done && !correct ? <Button onClick={() => setAnswer([])}>Retry</Button> : null}
    </section>
  )
}
