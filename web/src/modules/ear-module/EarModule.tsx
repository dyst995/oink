import { useEffect, useState } from 'react'
import { useLaunchConfig } from '../../practice/useLaunchConfig.ts'
import { Tabs } from '../../ui/Tabs.tsx'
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
import { HarmonyPanel, type HarmonyKind } from './panels/HarmonyPanel.tsx'
import { OptionsBar, stopTones } from './panels/shared.tsx'
import './ear.css'

const GROUPS = [
  { id: 'pitch', label: 'Pitch' },
  { id: 'tuning', label: 'Tuning' },
  { id: 'guitar', label: 'Guitar' },
  { id: 'harmony', label: 'Harmony' },
  { id: 'stats', label: 'Statistics' },
] as const

const SECTIONS = [
  { id: 'higher-lower', label: 'Higher or lower', group: 'pitch' },
  { id: 'same-different', label: 'Same or different', group: 'pitch' },
  { id: 'sharp-flat', label: 'Sharp or flat', group: 'pitch' },
  { id: 'match', label: 'Match a pitch', group: 'pitch' },
  { id: 'memory', label: 'Pitch memory', group: 'pitch' },
  { id: 'beats', label: 'Beats', group: 'tuning' },
  { id: 'relative', label: 'Relative tuning', group: 'tuning' },
  { id: 'detect', label: 'Out of tune', group: 'tuning' },
  { id: 'microphone', label: 'Real guitar', group: 'guitar' },
  { id: 'interval', label: 'Intervals', group: 'harmony' },
  { id: 'chord', label: 'Chord quality', group: 'harmony' },
  { id: 'scale', label: 'Scales', group: 'harmony' },
  { id: 'progression', label: 'Progressions', group: 'harmony' },
  { id: 'dictation', label: 'Dictation', group: 'harmony' },
  { id: 'stats', label: 'Statistics', group: 'stats' },
] as const

type SectionId = (typeof SECTIONS)[number]['id']
type GroupId = (typeof GROUPS)[number]['id']

function groupFor(section: SectionId): GroupId {
  return SECTIONS.find((item) => item.id === section)?.group ?? 'pitch'
}

export function EarModule() {
  const launch = useLaunchConfig()
  const launched = SECTIONS.some((item) => item.id === launch.skill) ? (launch.skill as SectionId) : 'higher-lower'
  const [store, setStore] = useState<EarStore>(() => loadEarStore())
  const [section, setSection] = useState<SectionId>(launched)
  const group = groupFor(section)
  const groupSections = SECTIONS.filter((item) => item.group === group)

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
  const launchedQuestions = launch.questions ? Number(launch.questions) : null
  const exerciseSettings = {
    ...store.settings,
    level: skillLevel,
    questions: launchedQuestions && Number.isFinite(launchedQuestions) ? launchedQuestions : store.settings.questions,
  }

  return (
    <section className="ear-page" aria-label="Ear training">
      <Tabs
        label="Ear training groups"
        value={group}
        items={GROUPS}
        onChange={(next) => {
          const first = SECTIONS.find((item) => item.group === next)
          if (first) setSection(first.id)
        }}
      />
      {groupSections.length > 1 ? (
        <Tabs label="Ear training exercises" value={section} items={groupSections} onChange={setSection} />
      ) : null}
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
      {section === 'interval' || section === 'chord' || section === 'scale' || section === 'progression' || section === 'dictation' ? (
        <HarmonyPanel key={section} kind={section as HarmonyKind} settings={exerciseSettings} onTrial={record} />
      ) : null}
      {section === 'stats' ? <StatsPanel trials={store.trials} levels={store.levels} fallback={store.settings.level} /> : null}
    </section>
  )
}

export type { SkillId }
