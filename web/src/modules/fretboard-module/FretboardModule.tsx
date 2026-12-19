import { useMemo, useState } from 'react'
import { useLaunchConfig } from '../../practice/useLaunchConfig.ts'
import { CompactMetronome } from '../rhythm-module/index.ts'
import { characteristicNote } from '../../theory/harmony.ts'
import { HearButton } from '../../ui/HearButton.tsx'
import { FlashcardTrainer } from './trainer/FlashcardTrainer.tsx'
import { FormulaEditor } from './FormulaEditor.tsx'
import { Fretboard } from './Fretboard.tsx'
import {
  FretboardControls,
  type FocusMode,
  type LabelMode,
} from './FretboardControls.tsx'
import { NoteInspector, type SelectedNote } from './NoteInspector.tsx'
import { PatternSelector } from './PatternSelector.tsx'
import { TheoryInspector } from './TheoryInspector.tsx'
import { ThirdsOption } from './ThirdsOption.tsx'
import { buildScaleShapes, shapeRegions, shapesContainingFret } from './shapes.ts'
import {
  KEY_OPTIONS,
  findPresetByFormula,
  parseFormula,
  parseKey,
  scaleThirdPairs,
  type FormulaKind,
  type FormulaPreset,
  type ThirdPair,
} from './theory.ts'
import './fretboard.css'

const DEFAULT_KEY = 'C'
const DEFAULT_FORMULA = '1 2 3 4 5 6 7'

function thirdsDetail(pitchClass: number | undefined, pair: ThirdPair | null): string | null {
  if (pitchClass === undefined || !pair) return null
  if (pitchClass !== pair.from.pitchClass && pitchClass !== pair.to.pitchClass) return null
  const way = pair.direction === 'ascending' ? 'ascending' : 'descending'
  return `${pair.from.name}–${pair.to.name} · ${way} · sequence ${pair.step}`
}

export function FretboardModule() {
  const launch = useLaunchConfig()
  const [keyId, setKeyId] = useState(launch.key ?? DEFAULT_KEY)
  const [formula, setFormula] = useState(launch.formula ?? DEFAULT_FORMULA)
  const [formulaKind, setFormulaKind] = useState<FormulaKind>('degrees')
  const [formulaOpen, setFormulaOpen] = useState(false)
  const [labelMode, setLabelMode] = useState<LabelMode>('notes')
  const [showRoots, setShowRoots] = useState(true)
  const [showLabels, setShowLabels] = useState(true)
  const [showFretNumbers, setShowFretNumbers] = useState(true)
  const [showNonPattern, setShowNonPattern] = useState(false)
  const [showShapes, setShowShapes] = useState(false)
  const [focusMode, setFocusMode] = useState<FocusMode>('all')
  const [focusDegree, setFocusDegree] = useState('1')
  const [focusInterval, setFocusInterval] = useState(0)
  const [showThirds, setShowThirds] = useState(false)
  const [selectedPairId, setSelectedPairId] = useState<string | null>(null)
  const [selected, setSelected] = useState<SelectedNote | null>(null)
  const [view, setView] = useState<'explore' | 'practice'>('explore')

  const parsed = useMemo(() => {
    try {
      const key = parseKey(keyId)
      const result = parseFormula(formula, key, formulaKind)
      return { key, result, error: null as string | null }
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Enter a valid formula.'
      return { key: null, result: null, error: message }
    }
  }, [formula, formulaKind, keyId])

  const tones = parsed.result?.tones ?? []
  const thirdPairs = useMemo(
    () => scaleThirdPairs(parsed.result?.tones ?? []),
    [parsed.result],
  )
  const selectedPair = useMemo(() => {
    if (!showThirds || !selectedPairId) return null
    return (
      thirdPairs.ascending.find((pair) => pair.id === selectedPairId) ??
      thirdPairs.descending.find((pair) => pair.id === selectedPairId) ??
      null
    )
  }, [showThirds, selectedPairId, thirdPairs])
  const pattern = findPresetByFormula(formula)
  const characteristic = characteristicNote(pattern?.id, tones)
  const pairNotes = useMemo(() => {
    if (selectedPair) return new Set([selectedPair.from.pitchClass, selectedPair.to.pitchClass])
    if (!characteristic) return null
    const tone = tones.find((item) => item.degreeLabel === characteristic.degreeLabel)
    return tone ? new Set([tone.pitchClass]) : null
  }, [selectedPair, characteristic, tones])
  const rootPitchClass = parsed.key?.pitchClass
  const shapes = useMemo(
    () => (rootPitchClass === undefined ? [] : buildScaleShapes(rootPitchClass)),
    [rootPitchClass],
  )
  const patternLabel = pattern?.label ?? 'Custom formula'
  const activeFocusDegree = tones.some((tone) => tone.degreeLabel === focusDegree)
    ? focusDegree
    : (tones[0]?.degreeLabel ?? '1')
  const activeFocusInterval = tones.some((tone) => tone.semitones === focusInterval)
    ? focusInterval
    : (tones[0]?.semitones ?? 0)
  const resolvedSelected = selected
    ? {
        ...selected,
        tone: tones.find((item) => item.pitchClass === selected.pitchClass) ?? null,
        shapes: showShapes ? shapesContainingFret(selected.fret, shapes) : [],
      }
    : null

  function handlePreset(preset: FormulaPreset) {
    setFormula(preset.formula)
    setFormulaKind(preset.kind ?? 'degrees')
    if (preset.category === 'custom') setFormulaOpen(true)
  }

  return (
    <section className="fretboard-module" aria-label="Fretboard">
      <div className="fx-chip-row" role="tablist" aria-label="Fretboard views">
        <button
          type="button"
          role="tab"
          className={view === 'explore' ? 'ui-tab is-active' : 'ui-tab'}
          aria-selected={view === 'explore'}
          onClick={() => setView('explore')}
        >
          Explore
        </button>
        <button
          type="button"
          role="tab"
          className={view === 'practice' ? 'ui-tab is-active' : 'ui-tab'}
          aria-selected={view === 'practice'}
          onClick={() => setView('practice')}
        >
          Practice
        </button>
      </div>

      {view === 'practice' ? (
        <FlashcardTrainer />
      ) : (
        <>
      <section className="fx-config" aria-label="Configuration">
        <div className="fx-config-row">
          <label className="fx-field fx-root">
            <span>Root</span>
            <select value={keyId} onChange={(event) => setKeyId(event.target.value)}>
              {KEY_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {parseKey(option).name}
                </option>
              ))}
            </select>
          </label>

          <PatternSelector formula={formula} onSelect={handlePreset} />
        </div>
        <div className="fx-actions">
          <HearButton pitchClasses={tones.map((tone) => tone.pitchClass)} contour="up-down" label="Hear scale" />
          <button
            type="button"
            className={showShapes ? 'ui-tab is-active' : 'ui-tab'}
            aria-pressed={showShapes}
            onClick={() => setShowShapes((value) => !value)}
          >
            Positions
          </button>
        </div>

        <FormulaEditor
          formula={formula}
          kind={formulaKind}
          error={parsed.error}
          open={formulaOpen}
          onOpenChange={setFormulaOpen}
          onFormulaChange={(value) => {
            setFormula(value)
            if (!formulaOpen) setFormulaOpen(true)
          }}
          onKindChange={setFormulaKind}
        />

        {parsed.error && !formulaOpen ? (
          <p className="fx-error" role="alert">
            {parsed.error}
          </p>
        ) : null}
      </section>

      <section className="fx-stage" aria-label="Interactive fretboard">
        <Fretboard
          tones={tones}
          labelMode={labelMode}
          showRoots={showRoots}
          showLabels={showLabels}
          showFretNumbers={showFretNumbers}
          showNonPattern={showNonPattern}
          showShapes={showShapes}
          shapes={shapes}
          focusMode={focusMode}
          focusDegree={activeFocusDegree}
          focusInterval={activeFocusInterval}
          pairNotes={pairNotes}
          selected={resolvedSelected}
          onSelect={(note) =>
            setSelected((current) =>
              current?.string.id === note.string.id && current.fret === note.fret ? null : note,
            )
          }
        />

        <ul className="fx-legend" aria-label="Note legend">
          <li>
            <span className="fx-role-dot fx-role-root" aria-hidden="true" /> Root
          </li>
          <li>
            <span className="fx-role-dot fx-role-third" aria-hidden="true" /> Third
          </li>
          <li>
            <span className="fx-role-dot fx-role-fifth" aria-hidden="true" /> Fifth
          </li>
          <li>
            <span className="fx-role-dot fx-role-seventh" aria-hidden="true" /> Seventh
          </li>
          <li>
            <span className="fx-role-dot fx-role-other" aria-hidden="true" /> Other
          </li>
        </ul>

        {showShapes ? (
          <>
          <p className="fx-muted">
            Neighboring positions share frets:{' '}
            {shapes
              .map((shape, index) => {
                const next = shapes[(index + 1) % shapes.length]
                const shared = shape.frets.filter((fret) => next.frets.includes(fret))
                return shared.length ? `${shape.caged}–${next.caged} at ${shared.join(', ')}` : null
              })
              .filter(Boolean)
              .join('; ')}
          </p>
          <ul className="fx-shape-legend" aria-label="Shape box legend">
            {shapes.map((shape) => (
              <li key={shape.id} className={`fx-shape-item fx-shape-item-${shape.id}`}>
                <span className={`fx-shape-swatch fx-shape-${shape.id}`} aria-hidden="true" />
                <span>
                  <strong>
                    {shape.label}
                    <span className="fx-shape-form"> {shape.caged}</span>
                  </strong>
                  <span className="fx-muted fx-shape-meta">
                    {shape.positionLabel} · frets{' '}
                    {shapeRegions(shape.frets)
                      .map((region) =>
                        region.from === region.to
                          ? `${region.from}`
                          : `${region.from}–${region.to}`,
                      )
                      .join(', ')}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          </>
        ) : null}

        <NoteInspector
          selected={resolvedSelected}
          keyName={parsed.key?.name ?? keyId}
          patternLabel={patternLabel}
          thirdsDetail={thirdsDetail(resolvedSelected?.pitchClass, selectedPair)}
          onClear={() => setSelected(null)}
        />

        <details className="fx-display">
          <summary>Display and metronome</summary>
          <CompactMetronome />
          <ThirdsOption
            enabled={showThirds}
            available={thirdPairs.ascending.length > 0}
            pairs={thirdPairs}
            selectedId={showThirds ? selectedPair?.id ?? null : null}
            onEnabledChange={setShowThirds}
            onSelectPair={setSelectedPairId}
          />
          <FretboardControls
            labelMode={labelMode}
            onLabelModeChange={setLabelMode}
            showRoots={showRoots}
            onShowRootsChange={setShowRoots}
            showLabels={showLabels}
            onShowLabelsChange={setShowLabels}
            showFretNumbers={showFretNumbers}
            onShowFretNumbersChange={setShowFretNumbers}
            showNonPattern={showNonPattern}
            onShowNonPatternChange={setShowNonPattern}
            showShapes={showShapes}
            onShowShapesChange={setShowShapes}
            focusMode={focusMode}
            onFocusModeChange={setFocusMode}
            focusDegree={activeFocusDegree}
            onFocusDegreeChange={setFocusDegree}
            focusInterval={activeFocusInterval}
            onFocusIntervalChange={setFocusInterval}
            tones={tones}
          />
        </details>
      </section>

      {parsed.key && parsed.result ? (
        <TheoryInspector
          keyData={parsed.key}
          kind={parsed.result.kind}
          formula={formula}
          patternLabel={patternLabel}
          tones={tones}
        />
      ) : (
        <aside className="fx-theory is-empty" aria-label="Theory inspector">
          <p>Enter a valid formula to see theory details for the current selection.</p>
        </aside>
      )}
        </>
      )}
    </section>
  )
}
