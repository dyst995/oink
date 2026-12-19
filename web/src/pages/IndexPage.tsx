import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { readProgress } from '../practice/progress.ts'
import './index-page.css'

const PRACTICE = [
  { to: '/practice', label: 'Practice studio' },
  { to: '/metronome', label: 'Metronome' },
  { to: '/fretboard', label: 'Fretboard' },
  { to: '/funk', label: 'Funk rhythm' },
  { to: '/ear', label: 'Ear training' },
  { to: '/triads', label: 'Triads' },
  { to: '/arpeggios', label: 'Arpeggios' },
  { to: '/voicings', label: 'Voicings' },
]

export function IndexPage() {
  const dash = useMemo(() => readProgress(), [])

  return (
    <section className="home-page" aria-label="Dashboard">
      <div className="home-grid">
        <article className="home-card">
          <h2>Continue learning</h2>
          <p className="home-stage">{dash.lessonStage}</p>
          <p className="home-title">{dash.lessonTitle}</p>
          <p className="home-meta">{dash.lessonCount} lessons in the curriculum</p>
          <Link className="home-go" to={dash.lessonTo}>
            Resume
          </Link>
        </article>

        <article className="home-card">
          <h2>Today’s practice</h2>
          {dash.routineTitle ? (
            <>
              <p className="home-title">{dash.routineTitle}</p>
              <p className="home-meta">
                {dash.routineDone} of {dash.routineTotal} exercises done
              </p>
              <Link className="home-go" to="/practice">
                Open routine
              </Link>
            </>
          ) : (
            <p className="home-meta">Build a routine in Practice Studio.</p>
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
          {dash.funkRecent.length > 0 ? (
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
          {dash.favorites.length > 0 ? (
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
              <dd>{dash.lessonCount} lessons</dd>
            </div>
            <div>
              <dt>Ear training</dt>
              <dd>{dash.earAccuracy ? `${dash.earAccuracy} across ${dash.earTrials} ${dash.earTrials === 1 ? 'answer' : 'answers'}` : 'No answers yet'}</dd>
            </div>
            <div>
              <dt>Clean tempos</dt>
              <dd>
                {dash.cleanBpms.length > 0
                  ? dash.cleanBpms.map((item) => `${item.name} ${item.bpm}`).join(', ')
                  : 'None recorded'}
              </dd>
            </div>
          </dl>
        </article>
      </div>
    </section>
  )
}
