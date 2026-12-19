import { Fretboard, type FretRegion } from '../fretboard-module/Fretboard.tsx'
import type { SelectedNote } from '../fretboard-module/NoteInspector.tsx'
import type { FormulaTone } from '../fretboard-module/theory.ts'
import '../fretboard-module/fretboard.css'

type NeckBoardProps = {
  tones: readonly FormulaTone[]
  selected: SelectedNote | null
  onSelect: (note: SelectedNote) => void
  visibleNotes?: ReadonlySet<string> | null
  pairNotes?: ReadonlySet<number> | null
  bassKey?: string | null
  regions?: readonly FretRegion[]
  fretStart?: number
  fretEnd?: number
}

export function NeckBoard({
  tones,
  selected,
  onSelect,
  visibleNotes = null,
  pairNotes = null,
  bassKey = null,
  regions,
  fretStart,
  fretEnd,
}: NeckBoardProps) {
  return (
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
      pairNotes={pairNotes}
      selected={selected}
      onSelect={onSelect}
      visibleNotes={visibleNotes}
      bassKey={bassKey}
      regions={regions}
      fretStart={fretStart}
      fretEnd={fretEnd}
    />
  )
}
