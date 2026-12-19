import { Fretboard } from '../fretboard-module/Fretboard.tsx'
import { guitarString } from '../../theory/pitch.ts'
import { formulaTonesFromTriad } from './formulaTones.ts'
import { fretWindow, type TriadVoicing } from './theory.ts'

type TriadBoardProps = {
  voicing: TriadVoicing
  /** Low → high */
  stringLabels: readonly [string, string, string]
}

const NOOP = () => {}

export function TriadBoard({ voicing, stringLabels }: TriadBoardProps) {
  const { from, to } = fretWindow(voicing, 1)
  const strings = [...voicing.notes]
    .map((note) => guitarString(note.stringNumber))
    .sort((left, right) => left.number - right.number)
  const tones = formulaTonesFromTriad(voicing.notes.map((note) => note.tone))
  const visibleNotes = new Set(voicing.notes.map((note) => `${note.stringNumber}:${note.fret}`))
  const bassKey = `${voicing.bass.stringNumber}:${voicing.bass.fret}`

  return (
    <div
      className="triad-board-shared"
      role="img"
      aria-label={diagramLabel(voicing, stringLabels)}
    >
      <Fretboard
        tones={tones}
        labelMode="degrees"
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
        selected={null}
        onSelect={NOOP}
        interactive={false}
        strings={strings}
        visibleNotes={visibleNotes}
        dualLabel
        fretStart={from}
        fretEnd={to}
        bassKey={bassKey}
      />
    </div>
  )
}

function diagramLabel(
  voicing: TriadVoicing,
  stringLabels: readonly [string, string, string],
): string {
  return `${stringLabels.join(' ')} frets ${voicing.frets.join(', ')}; sounding ${voicing.soundingNames.join(', ')}`
}
