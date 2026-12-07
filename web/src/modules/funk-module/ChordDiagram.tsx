import { fretText, placeChord, type PlacedChord } from './theory/chords.ts'

const STRING_NAMES = ['e', 'B', 'G', 'D', 'A', 'E']

export function ChordDiagram({ shapeId, root }: { shapeId: string; root: string }) {
  const chord = placeChord(shapeId, root)
  const sounding = chord.frets.filter((fret) => fret > 0)
  const windowStart = sounding.length ? Math.min(...sounding) : 1
  return (
    <figure className="fk-diagram">
      <figcaption>
        <strong>{chord.name}</strong>
        <span>{chord.family}</span>
      </figcaption>
      <p className="fk-fret-text">{fretText(chord.frets)}</p>
      <div className="fk-diagram-grid" role="img" aria-label={diagramLabel(chord)}>
        {STRING_NAMES.map((name, displayIndex) => {
          const stringIndex = 5 - displayIndex
          const fret = chord.frets[stringIndex] ?? -1
          const finger = chord.fingers[stringIndex] ?? 0
          return (
            <div key={name} className="fk-string">
              <span className="fk-string-name">{name}</span>
              {fret < 0 ? <span className="fk-muted-string">x</span> : null}
              {Array.from({ length: 4 }, (_, column) => {
                const fretNumber = windowStart + column
                const dot = fret === fretNumber
                return (
                  <span key={fretNumber} className={dot ? 'fk-fret is-dot' : 'fk-fret'}>
                    {dot ? finger || '●' : column === 0 && displayIndex === 5 ? fretNumber : ''}
                  </span>
                )
              })}
            </div>
          )
        })}
      </div>
      <p className="fk-notes">Notes: {chord.notes.join(' · ')}</p>
      <p className="fk-help">{chord.blurb}</p>
    </figure>
  )
}

function diagramLabel(chord: PlacedChord): string {
  const frets = chord.frets.map((fret) => (fret < 0 ? 'muted' : `fret ${fret}`)).join(', ')
  return `${chord.name}. Strings from low E: ${frets}. Notes ${chord.notes.join(', ')}.`
}
