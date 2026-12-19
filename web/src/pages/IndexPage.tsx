import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { loadEarStore } from '../modules/ear-module/storage.ts'
import { CATALOG } from '../modules/funk-module/theory/catalog.ts'
import { loadFunkStore, type FunkStore } from '../modules/funk-module/storage.ts'
import { isTheoryTopicOpenable } from '../modules/theory-module/openTopics.ts'
import { THEORY_TOPICS, getTopic } from '../modules/theory-module/topics.ts'
import { lastTheoryVisit } from '../lib/theoryVisit.ts'
import './index-page.css'

type Dash = {
  lessonTitle: string
  lessonStage: string
  lessonTo: string
  lessonCount: number
  earAccuracy: string | null
  earTrials: number
  funkRecent: { id: string; name: string; bpm: number }[]
  favorites: { id: string; name: string }[]
  cleanBpms: { name: string; bpm: number }[]
}

function grooveName(store: FunkStore, id: string, fallback: string): string {
  return (
    store.custom.find((item) => item.id === id)?.name ??
    CATALOG.find((item) => item.id === id)?.name ??
    fallback
  )
}

function readDash(): Dash {
  const openable = THEORY_TOPICS.filter((topic) => isTheoryTopicOpenable(topic.id))
  const visit = lastTheoryVisit()
  const topic = (visit ? getTopic(visit.id) : undefined) ?? openable[0]
  const funk = loadFunkStore()
  const ear = loadEarStore()
  const trials = ear.trials
  const correct = trials.filter((trial) => trial.correct).length
  const favorites = Object.entries(funk.progress)
    .filter(([, progress]) => progress.favorite)
    .slice(0, 6)
    .map(([id]) => ({ id, name: grooveName(funk, id, id) }))
  const cleanBpms = Object.entries(funk.progress)
    .filter(([, progress]) => progress.cleanBpm > 0)
    .slice(0, 4)
    .map(([id, progress]) => ({ name: grooveName(funk, id, id), bpm: progress.cleanBpm }))

  return {
    lessonTitle: topic?.title ?? 'Theory curriculum',
    lessonStage: topic?.unit ?? 'Curriculum',
    lessonTo: topic ? `/theory/${topic.id}` : '/theory',
    lessonCount: openable.length,
    earAccuracy: trials.length > 0 ? `${Math.round((correct / trials.length) * 100)}%` : null,
    earTrials: trials.length,
    funkRecent: [...funk.history].reverse().slice(0, 4).map((entry) => ({ id: entry.id, name: entry.name, bpm: entry.bpm })),
    favorites,
    cleanBpms,
  }
}

const PRACTICE = [
  { to: '/metronome', label: 'Metronome' },
  { to: '/fretboard', label: 'Fretboard' },
  { to: '/funk', label: 'Funk rhythm' },
  { to: '/ear', label: 'Ear training' },
  { to: '/triads', label: 'Triads' },
  { to: '/arpeggios', label: 'Arpeggios' },
]

export function IndexPage() {
  const dash = useMemo(() => readDash(), [])

  return (
    <section className="home-page" aria-label="Dashboard">
      <div className="home-grid">
        <article className="home-card">
          <h2>Continue learning</h2>
          {dash ? (
            <>
              <p className="home-stage">{dash.lessonStage}</p>
              <p className="home-title">{dash.lessonTitle}</p>
              <p className="home-meta">{dash.lessonCount} lessons in the curriculum</p>
              <Link className="home-go" to={dash.lessonTo}>
                Resume
              </Link>
            </>
          ) : (
            <p className="home-meta">Loading your last lesson.</p>
          )}
        </article>

        <article className="home-card">
          <h2>Quick practice</h2>
          <div className="home-links">
            {PRACTICE.map((item) => (
              <Link key={item.to} to={item.to}>
                {item.label}
              </Link>
            ))}
          </div>
        </article>

        <article className="home-card">
          <h2>Recent activity</h2>
          {dash && dash.funkRecent.length > 0 ? (
            <ul>
              {dash.funkRecent.map((item, index) => (
                <li key={`${item.id}-${index}`}>
                  <Link to="/funk">{item.name}</Link>
                  <span>{item.bpm} BPM</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="home-meta">Funk practice you finish will show up here.</p>
          )}
        </article>

        <article className="home-card">
          <h2>Favorites</h2>
          {dash && dash.favorites.length > 0 ? (
            <ul>
              {dash.favorites.map((item) => (
                <li key={item.id}>
                  <Link to="/funk">{item.name}</Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="home-meta">Mark a funk groove as a favorite and it will be listed here.</p>
          )}
        </article>

        <article className="home-card home-card-wide">
          <h2>Progress</h2>
          <dl className="home-stats">
            <div>
              <dt>Curriculum</dt>
              <dd>{dash ? `${dash.lessonCount} lessons` : '—'}</dd>
            </div>
            <div>
              <dt>Ear training</dt>
              <dd>{dash?.earAccuracy ? `${dash.earAccuracy} across ${dash.earTrials} ${dash.earTrials === 1 ? 'answer' : 'answers'}` : 'No answers yet'}</dd>
            </div>
            <div>
              <dt>Clean tempos</dt>
              <dd>
                {dash && dash.cleanBpms.length > 0
                  ? dash.cleanBpms.map((item) => `${item.name} ${item.bpm}`).join(' · ')
                  : 'None recorded'}
              </dd>
            </div>
          </dl>
        </article>
      </div>
    </section>
  )
}
