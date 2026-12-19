import { useMemo, useState } from 'react'
import { useLaunchConfig } from '../../practice/useLaunchConfig.ts'
import { HearButton } from '../../ui/HearButton.tsx'
import { QualitySection } from './QualitySection.tsx'
import { WholeFretboardView } from './WholeFretboardView.tsx'
import {
  ROOT_OPTIONS,
  STRING_SETS,
  TRIAD_QUALITIES,
  buildTriad,
  type StringSetId,
  type TriadQualityId,
} from './theory.ts'
import '../fretboard-module/fretboard.css'
import './triad-explorer.css'

type QualityFilter = 'all' | TriadQualityId
type StringSetFilter = 'all' | StringSetId

export function TriadExplorer() {
  const launch = useLaunchConfig()
  const [root, setRoot] = useState<string>(launch.root ?? 'C')
  const [qualityFilter, setQualityFilter] = useState<QualityFilter>('all')
  const [neckQualityId, setNeckQualityId] = useState<TriadQualityId>('major')
  const [stringSetFilter, setStringSetFilter] = useState<StringSetFilter>('gbe')
  const [nextRoot, setNextRoot] = useState('F')
  const [nextQualityId, setNextQualityId] = useState<TriadQualityId>('major')

  const qualities = useMemo(
    () =>
      qualityFilter === 'all'
        ? TRIAD_QUALITIES
        : TRIAD_QUALITIES.filter((quality) => quality.id === qualityFilter),
    [qualityFilter],
  )

  const stringSets = useMemo(
    () =>
      stringSetFilter === 'all'
        ? STRING_SETS
        : STRING_SETS.filter((set) => set.id === stringSetFilter),
    [stringSetFilter],
  )

  const neckQuality =
    qualityFilter === 'all'
      ? (TRIAD_QUALITIES.find((quality) => quality.id === neckQualityId) ?? TRIAD_QUALITIES[0])
      : qualities[0]
  const currentTriad = buildTriad(root, neckQuality)
  const currentTones = currentTriad.map((tone) => tone.pitchClass)
  const nextQuality = TRIAD_QUALITIES.find((quality) => quality.id === nextQualityId) ?? TRIAD_QUALITIES[0]
  const nextTriad = buildTriad(nextRoot, nextQuality)
  const nextTones = nextTriad.map((tone) => tone.pitchClass)
  const common = currentTriad.filter((tone) => nextTones.includes(tone.pitchClass))

  return (
    <section className="triad-explorer" aria-label="Guitar triad explorer">
      <div className="triad-controls" role="group" aria-label="Triad controls">
        <label className="triad-field">
          <span>Root</span>
          <select value={root} onChange={(event) => setRoot(event.target.value)}>
            {ROOT_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>

        <label className="triad-field">
          <span>Quality</span>
          <select
            value={qualityFilter}
            onChange={(event) => {
              const next = event.target.value as QualityFilter
              setQualityFilter(next)
              if (next !== 'all') setNeckQualityId(next)
            }}
          >
            <option value="all">All four qualities</option>
            {TRIAD_QUALITIES.map((quality) => (
              <option key={quality.id} value={quality.id}>
                {quality.label}
              </option>
            ))}
          </select>
        </label>

        <label className="triad-field">
          <span>String set</span>
          <select
            value={stringSetFilter}
            onChange={(event) => setStringSetFilter(event.target.value as StringSetFilter)}
          >
            <option value="all">All string sets</option>
            {STRING_SETS.map((set) => (
              <option key={set.id} value={set.id}>
                {set.label}
              </option>
            ))}
          </select>
        </label>

        {qualityFilter === 'all' ? (
          <label className="triad-field">
            <span>Neck quality</span>
            <select
              value={neckQualityId}
              onChange={(event) => setNeckQualityId(event.target.value as TriadQualityId)}
            >
              {TRIAD_QUALITIES.map((quality) => (
                <option key={quality.id} value={quality.id}>
                  {quality.label}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <HearButton pitchClasses={currentTones} together label="Hear triad" />
      </div>

      <div className="triad-controls" role="group" aria-label="Voice leading">
        <label className="triad-field">
          <span>Next root</span>
          <select value={nextRoot} onChange={(event) => setNextRoot(event.target.value)}>
            {ROOT_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
        <label className="triad-field">
          <span>Next quality</span>
          <select value={nextQualityId} onChange={(event) => setNextQualityId(event.target.value as TriadQualityId)}>
            {TRIAD_QUALITIES.map((quality) => (
              <option key={quality.id} value={quality.id}>
                {quality.label}
              </option>
            ))}
          </select>
        </label>
        <HearButton pitchClasses={nextTones} together label="Hear next triad" />
        <p>
          Common tones stay: {common.length ? common.map((tone) => tone.name).join(', ') : 'none'}.
          Other voices move by step into {nextRoot} {nextQuality.label.toLowerCase()}.
        </p>
      </div>

      <div className="triad-legend" aria-label="Degree colors">
        <span className="triad-legend-item">
          <span className="triad-legend-swatch triad-dot-root" /> Root / 1
        </span>
        <span className="triad-legend-item">
          <span className="triad-legend-swatch triad-dot-third" /> Third
        </span>
        <span className="triad-legend-item">
          <span className="triad-legend-swatch triad-dot-fifth" /> Fifth
        </span>
        <span className="triad-legend-item triad-legend-bass">Bass note outlined</span>
      </div>

      <WholeFretboardView root={root} quality={neckQuality} stringSets={stringSets} />

      <div className="triad-results">
        {stringSets.map((stringSet) =>
          qualities.map((quality) => (
            <QualitySection
              key={`${stringSet.id}-${quality.id}`}
              root={root}
              quality={quality}
              stringSet={stringSet}
            />
          )),
        )}
      </div>
    </section>
  )
}
