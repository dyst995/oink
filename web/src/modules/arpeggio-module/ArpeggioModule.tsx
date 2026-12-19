import { useMemo, useState } from 'react'
import { useLaunchConfig } from '../../practice/useLaunchConfig.ts'
import { HearButton } from '../../ui/HearButton.tsx'
import { Fretboard } from '../fretboard-module/Fretboard.tsx'
import type { SelectedNote } from '../fretboard-module/NoteInspector.tsx'
import { FRET_COUNT, parseKey } from '../fretboard-module/theory.ts'
import { buildScaleShapes } from '../fretboard-module/shapes.ts'
import '../fretboard-module/fretboard.css'
import { inversionLesson, lessonFor, patternLesson } from './descriptions.ts'
import { Lesson } from './Lesson.tsx'
import { buildPatterns, inactiveFrets, inactiveStrings, patternKeys, STRING_SETS } from './patterns.ts'
import { buildPracticePatterns } from './practice.ts'
import {
  ARPEGGIO_QUALITIES,
  KEY_OPTIONS,
  TUNINGS,
  arpeggioTones,
  chordSymbol,
  degreeRoleName,
  hitsForTones,
  invertTones,
  inversionsFor,
  qualityById,
  tuningById,
  type ArpeggioQualityId,
  type InversionId,
  type TuningId,
} from './theory.ts'
import { TrainingPanel } from './TrainingPanel.tsx'
import './arpeggio.css'

type Section = 'explorer' | 'inversions' | 'practice' | 'training'
type LabelChoice = 'notes' | 'degrees' | 'both'

const SECTIONS: { id: Section; label: string }[] = [
  { id: 'explorer', label: 'Explorer' },
  { id: 'inversions', label: 'Inversions' },
  { id: 'practice', label: 'Practice patterns' },
  { id: 'training', label: 'Training' },
]

export function ArpeggioModule() {
  const launch = useLaunchConfig()
  const [section, setSection] = useState<Section>('explorer')
  const [root, setRoot] = useState(launch.root ?? 'C')
  const [qualityId, setQualityId] = useState<ArpeggioQualityId>(
    ARPEGGIO_QUALITIES.some((quality) => quality.id === launch.quality) ? (launch.quality as ArpeggioQualityId) : 'major7',
  )
  const [tuningId, setTuningId] = useState<TuningId>('standard')
  const [fretMin, setFretMin] = useState(0)
  const [fretMax, setFretMax] = useState(12)
  const [stringSetId, setStringSetId] = useState('all')
  const [positionId, setPositionId] = useState<string | 'all'>('all')
  const [patternId, setPatternId] = useState('all')
  const [inversion, setInversion] = useState<InversionId>('root')
  const [labelChoice, setLabelChoice] = useState<LabelChoice>('both')
  const [practiceId, setPracticeId] = useState('asc')
  const [selected, setSelected] = useState<SelectedNote | null>(null)

  const quality = qualityById(qualityId)
  const tuning = tuningById(tuningId)
  const tones = useMemo(() => arpeggioTones(root, quality), [root, quality])
  const stringSet = STRING_SETS.find((set) => set.id === stringSetId) ?? STRING_SETS[0]
  const stringNumbers = useMemo(() => new Set(stringSet.stringNumbers), [stringSet])
  const patterns = useMemo(
    () =>
      buildPatterns({
        tones,
        quality,
        tuning,
        fretMin,
        fretMax,
        stringNumbers,
        positionId,
      }),
    [tones, quality, tuning, fretMin, fretMax, stringNumbers, positionId],
  )
  const pattern = patterns.find((item) => item.id === patternId) ?? patterns[0]
  const lesson = lessonFor(root, quality, tones)
  const inverted = invertTones(tones, inversion)
  const inversionOptions = inversionsFor(quality)
  const practice = useMemo(() => buildPracticePatterns(tones, quality, pattern ?? null), [tones, quality, pattern])
  const practicePattern = practice.find((item) => item.id === practiceId) ?? practice[0]
  const shapes = tuningId === 'standard' ? buildScaleShapes(parseKey(root).pitchClass) : []

  const visibleNotes = useMemo(() => {
    if (section === 'practice' && practicePattern && practicePattern.hits.length > 0) {
      return new Set(practicePattern.hits.map((hit) => `${hit.stringId}:${hit.fret}`))
    }
    if (section === 'inversions') {
      const inversionPattern = patterns.find((item) => item.kind === 'inversion' && item.inversion === inversion)
      if (inversionPattern) return patternKeys(inversionPattern)
      return null
    }
    if (!pattern || pattern.kind === 'all') {
      return new Set(
        hitsForTones(tones, tuning.strings, fretMin, fretMax, stringNumbers).map(
          (hit) => `${hit.stringId}:${hit.fret}`,
        ),
      )
    }
    return patternKeys(pattern)
  }, [section, practicePattern, inversion, patterns, pattern, tones, tuning, fretMin, fretMax, stringNumbers])

  return (
    <section className="arpeggio-module fretboard-module" aria-label="Arpeggio explorer">
      <div className="arp-tabs" role="tablist" aria-label="Arpeggio sections">
        {SECTIONS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={section === item.id}
            className={section === item.id ? 'is-active' : ''}
            onClick={() => setSection(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {section !== 'training' ? (
        <div className="arp-controls" role="group" aria-label="Arpeggio controls">
          <label>
            <span>Root</span>
            <select value={root} onChange={(event) => setRoot(event.target.value)}>
              {KEY_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Arpeggio</span>
            <select
              value={qualityId}
              onChange={(event) => {
                const next = event.target.value as ArpeggioQualityId
                setQualityId(next)
                if (qualityById(next).family === 'triad' && inversion === 'third') setInversion('root')
                setPatternId('all')
              }}
            >
              {ARPEGGIO_QUALITIES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.alias ? `${item.label} / ${item.alias}` : item.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Position</span>
            <select value={positionId} onChange={(event) => setPositionId(event.target.value)}>
              <option value="all">All positions</option>
              {buildPatterns({
                tones,
                quality,
                tuning,
                fretMin,
                fretMax,
                stringNumbers,
                positionId: 'all',
              })
                .filter((item) => item.kind === 'position')
                .map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
            </select>
          </label>
        </div>
      ) : null}

      {section !== 'training' ? (
        <div className="arp-controls" role="group" aria-label="Neck window">
          <label>
            <span>Tuning</span>
            <select value={tuningId} onChange={(event) => setTuningId(event.target.value as TuningId)}>
              {TUNINGS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>From fret</span>
            <select
              value={fretMin}
              onChange={(event) => {
                const next = Number(event.target.value)
                setFretMin(next)
                if (next > fretMax) setFretMax(next)
              }}
            >
              {Array.from({ length: FRET_COUNT + 1 }, (_, fret) => (
                <option key={fret} value={fret}>
                  {fret}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>To fret</span>
            <select
              value={fretMax}
              onChange={(event) => {
                const next = Number(event.target.value)
                setFretMax(next)
                if (next < fretMin) setFretMin(next)
              }}
            >
              {Array.from({ length: FRET_COUNT + 1 }, (_, fret) => (
                <option key={fret} value={fret}>
                  {fret}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Strings</span>
            <select value={stringSetId} onChange={(event) => setStringSetId(event.target.value)}>
              {STRING_SETS.map((set) => (
                <option key={set.id} value={set.id}>
                  {set.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Labels</span>
            <select value={labelChoice} onChange={(event) => setLabelChoice(event.target.value as LabelChoice)}>
              <option value="both">Notes and degrees</option>
              <option value="notes">Note names</option>
              <option value="degrees">Degrees</option>
            </select>
          </label>
        </div>
      ) : null}

      {section === 'explorer' || section === 'inversions' || section === 'practice' ? (
        <>
          <div className="arp-summary">
            <p>
              <strong>{chordSymbol(root, quality)}</strong>
              <span>{tones.map((tone) => `${tone.name} ${tone.degreeLabel}`).join(' · ')}</span>
            </p>
            {quality.alias ? <p className="arp-alias">{quality.alias} is the same chord: {quality.formula.replaceAll(' ', ' – ')}.</p> : null}
            <HearButton
              pitchClasses={(section === 'inversions' ? inverted : tones).map((tone) => tone.pitchClass)}
              label={section === 'inversions' ? 'Hear inversion' : 'Hear arpeggio'}
            />
            {tones.find((tone) => tone.degreeLabel === '3' || tone.degreeLabel === '♭3') ? (
              <p>
                Characteristic tone: {tones.find((tone) => tone.degreeLabel === '3' || tone.degreeLabel === '♭3')?.name}{' '}
                {tones.find((tone) => tone.degreeLabel === '7' || tone.degreeLabel === '♭7')
                  ? `and ${tones.find((tone) => tone.degreeLabel === '7' || tone.degreeLabel === '♭7')?.name}`
                  : ''}
              </p>
            ) : null}
            {selected?.tone ? (
              <p className="arp-selected">
                {selected.tone.name}, {selected.tone.degreeLabel}, {degreeRoleName(selected.tone)} · string {selected.string.label}, fret {selected.fret}
              </p>
            ) : null}
          </div>

          <Fretboard
            tones={tones}
            labelMode={labelChoice === 'degrees' ? 'degrees' : 'notes'}
            dualLabel={labelChoice === 'both'}
            showRoots
            showLabels
            showFretNumbers
            showNonPattern={false}
            showShapes={tuningId === 'standard' && pattern?.kind === 'position'}
            shapes={shapes}
            focusMode="all"
            focusDegree=""
            focusInterval={0}
            pairNotes={null}
            selected={selected}
            onSelect={setSelected}
            strings={tuning.strings}
            visibleNotes={visibleNotes}
            inactiveFrets={inactiveFrets(fretMin, fretMax)}
            inactiveStringIds={inactiveStrings(tuning.strings, stringNumbers)}
          />
        </>
      ) : null}

      {section === 'explorer' ? (
        <>
          <div className="arp-patterns" role="listbox" aria-label="Arpeggio patterns">
            {patterns
              .filter((item) => positionId === 'all' ? item.kind === 'all' || item.kind === 'position' : true)
              .map((item) => (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={pattern?.id === item.id}
                className={pattern?.id === item.id ? 'is-active' : ''}
                onClick={() => setPatternId(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          {pattern ? <p className="arp-pattern-note">{patternLesson(pattern.kind, pattern.label)} {pattern.detail}</p> : null}
          <Lesson lesson={lesson} />
        </>
      ) : null}

      {section === 'inversions' ? (
        <div className="arp-inversions">
          <div className="arp-patterns" role="tablist" aria-label="Inversions">
            {inversionOptions.map((item) => (
              <button
                key={item.id}
                type="button"
                className={inversion === item.id ? 'is-active' : ''}
                onClick={() => setInversion(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="arp-order">
            {inverted.map((tone) => tone.name).join(' – ')}
          </p>
          <p>
            {inversionLesson(
              inversionOptions.find((item) => item.id === inversion)?.label ?? 'Root position',
              inverted[0]?.name ?? '',
              inverted[0]?.degreeLabel ?? '',
              chordSymbol(root, quality),
            )}
          </p>
          <p className="arp-pattern-note">
            Bass and starting tone: {inverted[0]?.name} ({inverted[0]?.degreeLabel}). The remaining tones stay {inverted.slice(1).map((tone) => tone.name).join(', ')}.
          </p>
          <Lesson lesson={lesson} />
        </div>
      ) : null}

      {section === 'practice' ? (
        <div className="arp-practice">
          {['Basic', 'Permutations', 'Guitar patterns', 'Connections'].map((group) => (
            <div key={group} className="arp-practice-group">
              <h2>{group}</h2>
              <div className="arp-patterns">
                {practice
                  .filter((item) => item.group === group)
                  .map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={practicePattern?.id === item.id ? 'is-active' : ''}
                      onClick={() => setPracticeId(item.id)}
                    >
                      {item.label}
                    </button>
                  ))}
              </div>
            </div>
          ))}
          {practicePattern ? (
            <div className="arp-sequence">
              <p>
                <strong>{practicePattern.label}</strong>
                <span>{practicePattern.sequence.join(' → ')}</span>
              </p>
              <p>Degrees: {practicePattern.degrees.join(' → ')}</p>
              <p>{practicePattern.note}</p>
            </div>
          ) : null}
        </div>
      ) : null}

      {section === 'training' ? <TrainingPanel tuningId={tuningId} /> : null}
    </section>
  )
}

