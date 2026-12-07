import { useEffect, useState } from 'react'
import { getMetronomeEngine } from '../rhythm-module/audio/engine.ts'
import { getToneBench } from './audio/tones.ts'
import { adaptLevel } from './theory/pitch.ts'
import { loadEarStore, saveEarStore, type EarSettings, type EarStore } from './storage.ts'
import type { SkillId, Trial } from './theory/stats.ts'
import { Discrimination } from './panels/Discrimination.tsx'
import { BeatsPanel } from './panels/BeatsPanel.tsx'
import { MatchingPanel } from './panels/MatchingPanel.tsx'
import { GuitarPanel } from './panels/GuitarPanel.tsx'
import { MicPanel } from './panels/MicPanel.tsx'
import { StatsPanel } from './panels/StatsPanel.tsx'
import { OptionsBar, stopTones } from './panels/shared.tsx'
import './ear.css'

const SECTIONS = [
  { id: 'higher-lower', label: 'Higher or lower' },
  { id: 'same-different', label: 'Same or different' },
  { id: 'sharp-flat', label: 'Sharp or flat' },
  { id: 'beats', label: 'Beats' },
  { id: 'match', label: 'Match a pitch' },
  { id: 'memory', label: 'Pitch memory' },
  { id: 'relative', label: 'Relative tuning' },
  { id: 'detect', label: 'Out of tune' },
  { id: 'microphone', label: 'Real guitar' },
  { id: 'stats', label: 'Statistics' },
] as const

type SectionId = (typeof SECTIONS)[number]['id']

export function EarModule() {
  const [store, setStore] = useState<EarStore>(() => loadEarStore())
  const [section, setSection] = useState<SectionId>('higher-lower')

  useEffect(() => {
    getMetronomeEngine().stop()
    getToneBench().setVolume(store.settings.volume)
    return () => stopTones()
  }, [store.settings.volume])

  useEffect(() => {
    saveEarStore(store)
  }, [store])

  function patch(next: Partial<EarSettings>) {
    setStore((current) => ({
      ...current,
      settings: { ...current.settings, ...next },
      levels: next.level ? {} : current.levels,
    }))
  }

  function record(trial: Trial) {
    setStore((current) => {
      const skill = trial.skill
      const streak = [...(current.streak[skill] ?? []), trial.correct].slice(-8)
      const currentLevel = current.levels[skill] ?? current.settings.level
      const level = streak.length === 8 ? adaptLevel(currentLevel, streak, current.settings.adaptive) : currentLevel
      return {
        settings: current.settings,
        trials: [...current.trials, trial].slice(-400),
        streak: { ...current.streak, [skill]: level === currentLevel ? streak : [] },
        levels: { ...current.levels, [skill]: level },
      }
    })
  }

  const skillLevel = section === 'stats' ? store.settings.level : store.levels[section] ?? store.settings.level
  const exerciseSettings = { ...store.settings, level: skillLevel }

  return (
    <section className="ear-page" aria-label="Ear training">
      <label className="ear-skill-select">
        Exercise
        <select value={section} onChange={(event) => setSection(event.target.value as SectionId)}>
          {SECTIONS.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
      </label>
      <div className="ear-sections" role="tablist" aria-label="Ear training sections">
        {SECTIONS.map((item) => (
          <button key={item.id} type="button" role="tab" aria-selected={section === item.id} className={section === item.id ? 'is-active' : ''} onClick={() => setSection(item.id)}>
            {item.label}
          </button>
        ))}
      </div>
      {section === 'stats' ? null : (
        <details className="ear-settings">
          <summary>Audio and difficulty</summary>
          <OptionsBar settings={exerciseSettings} onChange={patch} />
        </details>
      )}
      {section === 'higher-lower' || section === 'same-different' || section === 'sharp-flat' ? (
        <Discrimination key={section} kind={section} settings={exerciseSettings} onTrial={record} onRestart={() => undefined} />
      ) : null}
      {section === 'beats' ? <BeatsPanel settings={exerciseSettings} onTrial={record} /> : null}
      {section === 'match' ? <MatchingPanel memory={false} settings={exerciseSettings} onTrial={record} /> : null}
      {section === 'memory' ? <MatchingPanel memory settings={exerciseSettings} onTrial={record} /> : null}
      {section === 'relative' ? <GuitarPanel mode="relative" settings={exerciseSettings} onTrial={record} /> : null}
      {section === 'detect' ? <GuitarPanel mode="detect" settings={exerciseSettings} onTrial={record} /> : null}
      {section === 'microphone' ? <MicPanel settings={exerciseSettings} onTrial={record} /> : null}
      {section === 'stats' ? <StatsPanel trials={store.trials} levels={store.levels} fallback={store.settings.level} /> : null}
    </section>
  )
}

export type { SkillId }
