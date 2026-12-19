import type { CSSProperties } from 'react'
import {
  FRET_COUNT,
  GUITAR_STRINGS,
  INLAY_FRETS,
  isChordToneDegree,
  pitchClassAt,
  type FormulaTone,
  type GuitarString,
} from './theory.ts'
import {
  shapeRegions,
  shapesContainingFret,
  type ScaleShape,
} from './shapes.ts'
import type { FocusMode, LabelMode } from './FretboardControls.tsx'
import type { SelectedNote } from './NoteInspector.tsx'

const STRING_GAUGE_BY_NUMBER: Record<number, number> = {
  1: 1,
  2: 1.5,
  3: 2,
  4: 2.4,
  5: 2.8,
  6: 3.4,
}

export type FretMarker = {
  stringId: string
  fret: number
  kind: 'ask' | 'correct' | 'wrong'
}

export type FretRegion = {
  id: string
  fromFret: number
  toFret: number
  fromStringNumber: number
  toStringNumber: number
  className?: string
  title?: string
}

type FretboardProps = {
  tones: readonly FormulaTone[]
  labelMode: LabelMode
  showRoots: boolean
  showLabels: boolean
  showFretNumbers: boolean
  showNonPattern: boolean
  showShapes: boolean
  shapes: readonly ScaleShape[]
  focusMode: FocusMode
  focusDegree: string
  focusInterval: number
  pairNotes: ReadonlySet<number> | null
  selected: SelectedNote | null
  onSelect: (note: SelectedNote) => void
  /** Practice markers. Omitted in the explorer. */
  markers?: readonly FretMarker[]
  /** Frets outside the practice range. */
  inactiveFrets?: ReadonlySet<number>
  /** Strings outside the practice range. */
  inactiveStringIds?: ReadonlySet<string>
  /** When false, cells do not accept answers. */
  interactive?: boolean
  /** Defaults to standard tuning. */
  strings?: readonly GuitarString[]
  /** When set, only these `stringId:fret` positions render as pattern notes. */
  visibleNotes?: ReadonlySet<string> | null
  /** Show the note name and the degree together. */
  dualLabel?: boolean
  /** First fret shown. Defaults to 0. */
  fretStart?: number
  /** Last fret shown. Defaults to the explorer neck length. */
  fretEnd?: number
  /** Overlay boxes, used for triad inversion outlines. */
  regions?: readonly FretRegion[]
  /** `stringId:fret` of the bass note, drawn with an outline. */
  bassKey?: string | null
}

function inlayLeft(fret: number, fretStart: number, fretEnd: number, hasOpen: boolean): string {
  const fretCount = hasOpen ? fretEnd : fretEnd - fretStart + 1
  if (hasOpen) {
    return `calc(var(--open-w) + (100% - var(--open-w)) * ${(fret - 0.5) / fretCount})`
  }
  return `calc(100% * ${(fret - fretStart + 0.5) / fretCount})`
}

function columnLeft(fret: number, fretStart: number, fretEnd: number, hasOpen: boolean): string {
  const fretCount = hasOpen ? fretEnd : fretEnd - fretStart + 1
  if (hasOpen) {
    if (fret <= 0) return '0px'
    return `calc(var(--open-w) + (100% - var(--open-w)) * ${(fret - 1) / fretCount})`
  }
  return `calc(100% * ${(fret - fretStart) / fretCount})`
}

function columnWidth(from: number, to: number, fretStart: number, fretEnd: number, hasOpen: boolean): string {
  const fretCount = hasOpen ? fretEnd : fretEnd - fretStart + 1
  if (hasOpen) {
    if (from <= 0) {
      if (to <= 0) return 'var(--open-w)'
      return `calc(var(--open-w) + (100% - var(--open-w)) * ${to} / ${fretCount})`
    }
    const count = to - from + 1
    return `calc((100% - var(--open-w)) * ${count} / ${fretCount})`
  }
  const count = to - from + 1
  return `calc(100% * ${count} / ${fretCount})`
}

function labelFor(tone: FormulaTone, labelMode: LabelMode): string {
  if (labelMode === 'degrees') return tone.degreeLabel
  if (labelMode === 'intervals') return tone.intervalShort
  if (labelMode === 'chord-tones') {
    if (tone.role === 'root') return 'R'
    if (tone.role === 'third') return '3'
    if (tone.role === 'fifth') return '5'
    if (tone.role === 'seventh') return '7'
    return '·'
  }
  return tone.name
}

function isFocused(
  tone: FormulaTone,
  focusMode: FocusMode,
  focusDegree: string,
  focusInterval: number,
): boolean {
  if (focusMode === 'all') return true
  if (focusMode === 'chord-tones') return isChordToneDegree(tone.degreeLabel)
  if (focusMode === 'degree') return tone.degreeLabel === focusDegree
  if (focusMode === 'interval') return tone.semitones === focusInterval
  return true
}

export function Fretboard({
  tones,
  labelMode,
  showRoots,
  showLabels,
  showFretNumbers,
  showNonPattern,
  showShapes,
  shapes,
  focusMode,
  focusDegree,
  focusInterval,
  pairNotes,
  selected,
  onSelect,
  markers,
  inactiveFrets,
  inactiveStringIds,
  interactive = true,
  strings = GUITAR_STRINGS,
  visibleNotes = null,
  dualLabel = false,
  fretStart = 0,
  fretEnd = FRET_COUNT,
  regions = [],
  bassKey = null,
}: FretboardProps) {
  const toneByPitchClass = new Map<number, FormulaTone>()
  for (const tone of tones) {
    if (!toneByPitchClass.has(tone.pitchClass)) toneByPitchClass.set(tone.pitchClass, tone)
  }
  const start = Math.max(0, Math.min(fretStart, fretEnd))
  const end = Math.max(start, fretEnd)
  const hasOpen = start === 0
  const fretCount = hasOpen ? end : end - start + 1
  const frets = Array.from({ length: end - start + 1 }, (_, index) => start + index)
  const markerMap = new Map(markers?.map((marker) => [`${marker.stringId}:${marker.fret}`, marker.kind]))
  const compact = strings.length < 6
  const stringIndex = new Map(strings.map((string, index) => [string.number, index]))

  return (
    <div className="board-scroll">
      <div
        className={[
          'fretboard',
          showShapes ? 'has-shapes' : '',
          interactive ? '' : 'is-static',
          hasOpen ? '' : 'is-windowed',
          compact ? 'is-compact' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        style={{ '--fret-count': fretCount } as CSSProperties}
        role="group"
        aria-label="Guitar fretboard"
      >
        {showFretNumbers ? (
          <div className="fret-numbers" aria-hidden="true">
            <span className="fret-number" />
            {frets.map((fret) => (
              <span key={fret} className="fret-number">
                {fret}
              </span>
            ))}
          </div>
        ) : null}

        <div className="board-body">
          <div className="headstock">
            {strings.map((string) => (
              <div
                className={inactiveStringIds?.has(string.id) ? 'string-label is-inactive' : 'string-label'}
                key={string.id}
              >
                {string.label}
              </div>
            ))}
          </div>

          <div className="neck">
            <div className="inlays" aria-hidden="true">
              {INLAY_FRETS.single
                .filter((fret) => fret >= Math.max(1, start) && fret <= end)
                .map((fret) => (
                  <span key={fret} className="inlay" style={{ left: inlayLeft(fret, start, end, hasOpen) }} />
                ))}
              {INLAY_FRETS.double >= Math.max(1, start) && INLAY_FRETS.double <= end ? (
                <>
                  <span
                    className="inlay inlay-high"
                    style={{ left: inlayLeft(INLAY_FRETS.double, start, end, hasOpen) }}
                  />
                  <span className="inlay inlay-low" style={{ left: inlayLeft(INLAY_FRETS.double, start, end, hasOpen) }} />
                </>
              ) : null}
            </div>

            {showShapes ? (
              <div className="shape-overlays" aria-hidden="true">
                {shapes.map((shape) =>
                  shapeRegions(shape.frets).map((region, regionIndex) => (
                    <div
                      key={`${shape.id}-${region.from}-${region.to}`}
                      className={`shape-box shape-box-${shape.id}`}
                      style={
                        {
                          '--shape-left': columnLeft(region.from, start, end, hasOpen),
                          '--shape-width': columnWidth(region.from, region.to, start, end, hasOpen),
                        } as CSSProperties
                      }
                      data-shape={shape.id}
                    >
                      {regionIndex === 0 ? (
                        <span className="shape-box-label">
                          <span className="shape-box-label-num">{shape.id}</span>
                          <span className="shape-box-label-text">{shape.caged}</span>
                        </span>
                      ) : (
                        <span className="shape-box-label is-continued">
                          <span className="shape-box-label-num">{shape.id}</span>
                        </span>
                      )}
                    </div>
                  )),
                )}
              </div>
            ) : null}

            {regions.length > 0 ? (
              <div className="region-overlays" aria-hidden="true">
                {regions.map((region) => {
                  const fromIndex = stringIndex.get(region.fromStringNumber)
                  const toIndex = stringIndex.get(region.toStringNumber)
                  if (fromIndex == null || toIndex == null) return null
                  const topIndex = Math.min(fromIndex, toIndex)
                  const bottomIndex = Math.max(fromIndex, toIndex)
                  const fromFret = Math.max(region.fromFret, start)
                  const toFret = Math.min(region.toFret, end)
                  if (toFret < fromFret) return null
                  return (
                    <div
                      key={region.id}
                      className={['neck-region', region.className].filter(Boolean).join(' ')}
                      title={region.title}
                      style={
                        {
                          '--region-left': columnLeft(fromFret, start, end, hasOpen),
                          '--region-width': columnWidth(fromFret, toFret, start, end, hasOpen),
                          '--region-top': `calc(var(--board-pad) + ${topIndex} * var(--row-h))`,
                          '--region-height': `calc(${bottomIndex - topIndex + 1} * var(--row-h))`,
                        } as CSSProperties
                      }
                    />
                  )
                })}
              </div>
            ) : null}

            {strings.map((string) => (
              <div
                className={inactiveStringIds?.has(string.id) ? 'string-row is-inactive' : 'string-row'}
                key={string.id}
              >
                <div className="string-line" style={{ height: STRING_GAUGE_BY_NUMBER[string.number] ?? 2 }} />
                {frets.map((fret) => {
                  const pitchClass = pitchClassAt(string.openPitchClass, fret)
                  const tone = toneByPitchClass.get(pitchClass) ?? null
                  const focused = tone
                    ? isFocused(tone, focusMode, focusDegree, focusInterval)
                    : false
                  const isSelected =
                    selected?.string.id === string.id && selected.fret === fret
                  const inVisible = !visibleNotes || visibleNotes.has(`${string.id}:${fret}`)
                  const showPatternNote = Boolean(tone && focused && inVisible)
                  const inPair = Boolean(showPatternNote && tone && pairNotes?.has(tone.pitchClass))
                  const secondary = Boolean(showPatternNote && pairNotes && tone && !inPair)
                  const showGhost =
                    (showNonPattern && !tone) ||
                    Boolean(tone && !focused) ||
                    Boolean(tone && focused && !inVisible && showNonPattern)
                  const containing = showShapes ? shapesContainingFret(fret, shapes) : []
                  const markerKind = markerMap.get(`${string.id}:${fret}`)
                  const fretInactive = Boolean(inactiveFrets?.has(fret) || inactiveStringIds?.has(string.id))
                  const canClick = interactive && !fretInactive
                  const markerClass = markerKind ? `is-${markerKind}` : ''
                  const isBass = bassKey === `${string.id}:${fret}`
                  function selectHere() {
                    onSelect({
                      string,
                      fret,
                      tone,
                      pitchClass,
                      shapes: containing,
                    })
                  }

                  return (
                    <div
                      key={fret}
                      className={[fret === 0 ? 'fret fret-open' : 'fret', fretInactive ? 'is-inactive' : '']
                        .filter(Boolean)
                        .join(' ')}
                    >
                      {showPatternNote && tone ? (
                        <button
                          type="button"
                          className={[
                            'note',
                            `note-${tone.role}`,
                            showRoots && tone.isRoot ? 'note-root' : '',
                            inPair ? 'is-pair' : '',
                            secondary ? 'is-secondary' : '',
                            isSelected ? 'is-selected' : '',
                            isBass ? 'is-bass' : '',
                            !showLabels ? 'is-unlabeled' : '',
                            markerClass,
                          ]
                            .filter(Boolean)
                            .join(' ')}
                          data-string={string.label}
                          data-fret={fret}
                          data-note={tone.name}
                          data-degree={tone.degreeLabel}
                          data-pair={pairNotes ? (inPair ? 'true' : 'false') : undefined}
                          aria-pressed={isSelected}
                          tabIndex={canClick ? 0 : -1}
                          aria-label={`${string.label} string, fret ${fret}, ${tone.degreeLabel}, ${tone.name}, ${tone.intervalName}${inPair ? ', highlighted thirds pair' : ''}${isBass ? ', bass' : ''}${containing.length ? `, shapes ${containing.map((s) => s.id).join(', ')}` : ''}`}
                          onClick={canClick ? selectHere : undefined}
                        >
                          {showLabels ? (
                            dualLabel ? (
                              <span className="note-dual">
                                <span>{tone.name}</span>
                                <span>{tone.degreeLabel}</span>
                              </span>
                            ) : (
                              labelFor(tone, labelMode)
                            )
                          ) : null}
                        </button>
                      ) : showGhost ? (
                        <button
                          type="button"
                          className={[
                            'note note-ghost',
                            isSelected ? 'is-selected' : '',
                            markerClass,
                          ]
                            .filter(Boolean)
                            .join(' ')}
                          aria-pressed={isSelected}
                          tabIndex={canClick ? 0 : -1}
                          aria-label={`${string.label} string, fret ${fret}${tone ? `, ${tone.name} (dimmed)` : ', outside pattern'}`}
                          onClick={canClick ? selectHere : undefined}
                        />
                      ) : (
                        <button
                          type="button"
                          className={['note-hit', isSelected ? 'is-selected' : '', markerClass]
                            .filter(Boolean)
                            .join(' ')}
                          tabIndex={canClick ? 0 : -1}
                          aria-label={
                            markerKind === 'ask'
                              ? `${string.label} string, fret ${fret}`
                              : `${string.label} string, fret ${fret}, empty`
                          }
                          onClick={canClick ? selectHere : undefined}
                        />
                      )}
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
