import { useMemo, useState } from 'react'
import { Fretboard, type FretRegion } from '../fretboard-module/Fretboard.tsx'
import { formulaTonesFromTriad } from './formulaTones.ts'
import {
  GUITAR_STRINGS,
  INVERSION_META,
  NECK_FRET_COUNT,
  buildTriad,
  chordSymbol,
  neckNotesForTriad,
  neckVoicings,
  type InversionId,
  type StringSet,
  type TriadQuality,
} from './theory.ts'

type WholeFretboardViewProps = {
  root: string
  quality: TriadQuality
  stringSets: readonly StringSet[]
}

const NOOP = () => {}

export function WholeFretboardView({ root, quality, stringSets }: WholeFretboardViewProps) {
  const [visibleInversions, setVisibleInversions] = useState<Record<InversionId, boolean>>({
    root: true,
    first: true,
    second: true,
  })

  const tones = useMemo(() => buildTriad(root, quality), [root, quality])
  const formulaTones = useMemo(() => formulaTonesFromTriad(tones), [tones])
  const notes = useMemo(() => neckNotesForTriad(tones), [tones])
  const voicings = useMemo(() => neckVoicings(tones, stringSets), [tones, stringSets])
  const highlighted = voicings.filter((voicing) => visibleInversions[voicing.inversion])
  const visibleNotes = useMemo(
    () => new Set(notes.map((note) => `${note.stringNumber}:${note.fret}`)),
    [notes],
  )
  const regions = useMemo<FretRegion[]>(
    () =>
      highlighted.map((voicing) => {
        const stringNumbers = voicing.notes.map((note) => note.stringNumber)
        return {
          id: `${voicing.stringSetId}-${voicing.inversion}-${voicing.frets.join('-')}`,
          fromFret: Math.min(...voicing.frets),
          toFret: Math.max(...voicing.frets),
          fromStringNumber: Math.min(...stringNumbers),
          toStringNumber: Math.max(...stringNumbers),
          className: `triad-outline-${voicing.inversion}`,
          title: `${INVERSION_META[voicing.inversion].label}: frets ${voicing.frets.join('–')}`,
        }
      }),
    [highlighted],
  )

  const symbol = chordSymbol(root, quality)

  return (
    <section className="triad-neck" aria-label="Whole fretboard view">
      <header className="triad-neck-header">
        <div>
          <p className="triad-inversion-kicker">Whole fretboard</p>
          <h2>
            {symbol}{' '}
            <span className="triad-neck-quality">{quality.label.toLowerCase()} triad</span>
          </h2>
          <p className="triad-neck-lede">
            Every chord tone on the neck, with close-position inversions outlined on{' '}
            {stringSets.length === 1 ? stringSets[0].label : 'all selected string sets'}.
          </p>
        </div>
        <div className="triad-neck-toggles" role="group" aria-label="Highlight inversions">
          {(Object.keys(INVERSION_META) as InversionId[]).map((id) => (
            <label key={id} className="triad-neck-toggle">
              <input
                type="checkbox"
                checked={visibleInversions[id]}
                onChange={() =>
                  setVisibleInversions((current) => ({ ...current, [id]: !current[id] }))
                }
              />
              <span className={`triad-neck-swatch triad-outline-${id}`} aria-hidden="true" />
              {INVERSION_META[id].label}
            </label>
          ))}
        </div>
      </header>

      <Fretboard
        tones={formulaTones}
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
        strings={GUITAR_STRINGS}
        visibleNotes={visibleNotes}
        fretEnd={NECK_FRET_COUNT}
        regions={regions}
      />
    </section>
  )
}
