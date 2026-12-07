import type { KeyboardEvent } from 'react'
import { CHORD_SHAPES, ROOTS, placeChord } from './theory/chords.ts'
import { COUNT, cellLabel, cellSymbol, strokeDirection, type EditTool, type FunkGroove } from './theory/model.ts'

type Props = {
  groove: FunkGroove
  tool: EditTool
  selectedBar: number
  currentSlot: number
  currentBar: number | null
  canPaste: boolean
  onTool: (tool: EditTool) => void
  onSelectBar: (bar: number) => void
  onCell: (bar: number, cell: number) => void
  onLockBar: (bar: number) => void
  onChord: (bar: number, chordId: string, root: string) => void
  onDuplicate: (bar: number) => void
  onRemove: (bar: number) => void
  onCopy: (bar: number) => void
  onPaste: (bar: number) => void
}

export function FunkGrid({
  groove,
  tool,
  selectedBar,
  currentSlot,
  currentBar,
  canPaste,
  onTool,
  onSelectBar,
  onCell,
  onLockBar,
  onChord,
  onDuplicate,
  onRemove,
  onCopy,
  onPaste,
}: Props) {
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const target = event.target
    if (!(target instanceof HTMLButtonElement) || target.dataset.bar == null) return
    const bar = Number(target.dataset.bar)
    const cell = Number(target.dataset.cell)
    const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowDown' ? 16 : event.key === 'ArrowUp' ? -16 : 0
    if (!delta) return
    event.preventDefault()
    const next = bar * 16 + cell + delta
    const nextBar = Math.floor(next / 16)
    const nextCell = next % 16
    const button = event.currentTarget.querySelector<HTMLButtonElement>(`button[data-bar="${nextBar}"][data-cell="${nextCell}"]`)
    button?.focus()
  }

  return (
    <div className="fk-grid-wrap" onKeyDown={onKeyDown}>
      <div className="fk-tool-row" role="radiogroup" aria-label="Edit tool">
        {(
          [
            ['sound', 'Sound'],
            ['accent', 'Accent'],
            ['lock', 'Lock'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={tool === id}
            className={tool === id ? 'fk-chip is-active' : 'fk-chip'}
            onClick={() => onTool(id)}
          >
            {label}
          </button>
        ))}
        <p className="fk-tool-help">
          {tool === 'sound'
            ? 'Click a cell to cycle silent, mute, chord, and sustain.'
            : tool === 'accent'
              ? 'Click a sounded or muted cell to add or remove the accent.'
              : 'Click a cell or a bar to lock it. Locked parts stay put when you generate again.'}
        </p>
      </div>

      <div className="fk-scroll">
        <div className="fk-table" role="grid" aria-label="Funk rhythm grid">
          {groove.bars.map((bar, barIndex) => (
            <div key={barIndex} className={selectedBar === barIndex ? 'fk-bar is-selected' : 'fk-bar'}>
              <div className="fk-bar-meta">
                <button type="button" className="fk-bar-name" onClick={() => onSelectBar(barIndex)}>
                  Bar {barIndex + 1}
                  {bar.locked ? ' locked' : ''}
                </button>
                <label>
                  <span className="fk-visually-hidden">Chord for bar {barIndex + 1}</span>
                  <select
                    value={bar.chordId}
                    onChange={(event) => onChord(barIndex, event.target.value, bar.root)}
                  >
                    {CHORD_SHAPES.map((shape) => (
                      <option key={shape.id} value={shape.id}>
                        {shape.family}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span className="fk-visually-hidden">Root for bar {barIndex + 1}</span>
                  <select value={bar.root} onChange={(event) => onChord(barIndex, bar.chordId, event.target.value)}>
                    {ROOTS.map((root) => (
                      <option key={root} value={root}>
                        {placeChord(bar.chordId, root).name}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="fk-bar-actions">
                  <button type="button" onClick={() => onLockBar(barIndex)}>
                    {bar.locked ? 'Unlock bar' : 'Lock bar'}
                  </button>
                  <button type="button" onClick={() => onCopy(barIndex)}>
                    Copy
                  </button>
                  <button type="button" onClick={() => onPaste(barIndex)} disabled={!canPaste || bar.locked}>
                    Paste
                  </button>
                  <button type="button" onClick={() => onDuplicate(barIndex)} disabled={groove.bars.length >= 8}>
                    Duplicate
                  </button>
                  <button type="button" onClick={() => onRemove(barIndex)} disabled={groove.bars.length <= 1}>
                    Remove
                  </button>
                </div>
              </div>
              <div className="fk-beats">
                {[0, 1, 2, 3].map((beat) => (
                  <div key={beat} className="fk-beat" role="row">
                    <div className="fk-beat-labels">
                      {COUNT.slice(beat * 4, beat * 4 + 4).map((label, offset) => {
                        const cellIndex = beat * 4 + offset
                        return (
                          <span key={label + cellIndex} className={currentSlot === cellIndex ? 'fk-count is-current' : 'fk-count'}>
                            {label}
                            <small>{strokeDirection(cellIndex)}</small>
                          </span>
                        )
                      })}
                    </div>
                    <div className="fk-beat-cells">
                      {bar.cells.slice(beat * 4, beat * 4 + 4).map((cell, offset) => {
                        const cellIndex = beat * 4 + offset
                        const symbol = cellSymbol(cell)
                        const playing = currentBar === barIndex && currentSlot === cellIndex
                        return (
                          <button
                            key={cellIndex}
                            type="button"
                            role="gridcell"
                            data-bar={barIndex}
                            data-cell={cellIndex}
                            className={[
                              'fk-cell',
                              `is-${cell.articulation}`,
                              cell.accent ? 'is-accent' : '',
                              cell.locked ? 'is-locked' : '',
                              playing ? 'is-current' : '',
                            ]
                              .filter(Boolean)
                              .join(' ')}
                            aria-label={cellLabel(cell, cellIndex)}
                            aria-current={playing ? 'true' : undefined}
                            onClick={() => {
                              onSelectBar(barIndex)
                              onCell(barIndex, cellIndex)
                            }}
                          >
                            {cell.accent ? <span className="fk-accent-mark">&gt;</span> : null}
                            <span>{symbol}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
