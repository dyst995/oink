import { BeatGrid } from './BeatGrid.tsx'
import { useTransport } from './MetronomeContext.tsx'
import { StaffNotation } from './StaffNotation.tsx'
import { usePracticeControls } from './usePracticeControls.ts'
import { beatTicks, beatsPerBar, type TimeSignature } from './theory/duration.ts'
import { accentMapFor } from './theory/spec.ts'
import { notesPerBar } from './theory/grid.ts'
import { uniformPattern } from './theory/questions.ts'
import { gapSilent, placeInBar } from './theory/schedule.ts'
import { nextTempoStep } from './theory/tempo.ts'

export function LiveMetronome({
  onCycle,
  onContinue,
  parts,
  sequenceNote,
}: {
  onCycle?: (index: number) => void
  onContinue: () => void
  parts: number
  sequenceNote: string
}) {
  const { settings } = usePracticeControls()
  const snap = useTransport()
  const place = snap.playing && !snap.waiting ? placeInBar(snap.tick, settings.signature, parts) : null
  const playBar = place ? place.bar - settings.countInBars : -1
  const gap = place ? gapSilent(settings.gap, playBar, place.beat, beatsPerBar(settings.signature)) : false
  const pattern = uniformPattern(settings.signature, 1, parts)
  const showGrid = settings.display !== 'notation'
  const showStaff = settings.display !== 'grid'
  const step = nextTempoStep(settings.tempo, settings.bpm, playBar)
  return (
    <div className="rh-stage">
      <p className="rh-position">
        {snap.countIn ? 'Count-in' : snap.playing ? `Bar ${Math.max(1, playBar + 1)} · beat ${place ? place.beat + 1 : 1}` : 'Stopped'}
        {snap.playing ? ` · ${Math.round(snap.bpm)} BPM` : ''}
        {gap ? ' · silent' : ''}
        {' · '}{notesPerBar(settings.signature, parts)} notes in the bar
      </p>
      {sequenceNote ? <p className="rh-position">{sequenceNote}</p> : null}
      {step && snap.playing ? (
        <button type="button" className="rh-btn" onClick={onContinue}>
          Continue to {step} BPM
        </button>
      ) : null}
      {showGrid ? (
        <BeatGrid
          signature={settings.signature}
          parts={parts}
          states={onCycle ? accentMapFor(settings) : accentMapFor({ ...settings, parts, accentMap: null })}
          activeSlot={place?.slotInBar ?? -1}
          gap={gap}
          onCycle={onCycle}
        />
      ) : null}
      {showStaff ? (
        <div className="rh-scroll">
          <StaffNotation signature={settings.signature} notes={pattern.notes} bars={1} activeTick={snap.playing && !snap.waiting ? localTick(snap.tick, settings) : null} />
        </div>
      ) : null}
    </div>
  )
}

function localTick(tick: number, settings: { signature: TimeSignature; countInBars: number }) {
  const size = beatTicks(settings.signature) * beatsPerBar(settings.signature)
  const origin = settings.countInBars * size
  if (tick < origin) return tick % size
  return (tick - origin) % size
}
