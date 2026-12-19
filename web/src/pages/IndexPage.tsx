import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { readProgress } from '../practice/progress.ts'
import './index-page.css'

const NECK = [
  { to: '/fretboard', label: 'Fretboard' },
  { to: '/triads', label: 'Triads' },
  { to: '/arpeggios', label: 'Arpeggios' },
  { to: '/voicings', label: 'Voicings' },
  { to: '/intervals', label: 'Intervals' },
]

const PRACTICE = [
  { to: '/practice', label: 'Practice studio' },
  { to: '/metronome', label: 'Metronome' },
  { to: '/ear', label: 'Ear training' },
  { to: '/funk', label: 'Funk rhythm' },
  { to: '/backing', label: 'Backing tracks' },
  { to: '/theory', label: 'Theory' },
]

export function IndexPage() {
  const dash = useMemo(() => readProgress(), [])

  return (
    <section className="home-page" aria-label="Dashboard">
      <div className="home-start">
        <article className="home-lead">
          <p className="home-kicker">Continue</p>
          <h1>{dash.lessonTitle}</h1>
          <p className="home-meta">{dash.lessonStage}</p>
          <Link className="home-go" to={dash.lessonTo}>
            Resume lesson
          </Link>
        </article>
        <article className="home-lead home-lead-quiet">
          <p className="home-kicker">Today</p>
          {dash.routineTitle ? (
            <>
              <h2>{dash.routineTitle}</h2>
              <p className="home-meta">
                {dash.routineDone} of {dash.routineTotal} exercises done
              </p>
              <Link className="home-go" to="/practice">
                Open routine
              </Link>
            </>
          ) : (
            <>
              <h2>No routine yet</h2>
              <p className="home-meta">Build one in Practice Studio.</p>
              <Link className="home-go" to="/practice">
                Open studio
              </Link>
            </>
          )}
        </article>
      </div>

      <section className="home-tools" aria-label="On the neck">
        <h2>On the neck</h2>
        <div className="home-tool-grid">
          {NECK.map((item) => (
            <Link key={item.to} to={item.to}>
              {item.label}
            </Link>
          ))}
        </div>
      </section>

      <section className="home-tools" aria-label="Practice">
        <h2>Practice</h2>
        <div className="home-tool-grid">
          {PRACTICE.map((item) => (
            <Link key={item.to} to={item.to}>
              {item.label}
            </Link>
          ))}
        </div>
      </section>

      <section className="home-quiet" aria-label="Recent work">
        <div>
          <h2>Recent</h2>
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
        </div>
        <div>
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
        </div>
        <div>
          <h2>Progress</h2>
          <dl className="home-stats">
            <div>
              <dt>Curriculum</dt>
              <dd>{dash.lessonCount} lessons</dd>
            </div>
            <div>
              <dt>Ear training</dt>
              <dd>
                {dash.earAccuracy
                  ? `${dash.earAccuracy} across ${dash.earTrials} ${dash.earTrials === 1 ? 'answer' : 'answers'}`
                  : 'No answers yet'}
              </dd>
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
        </div>
      </section>
    </section>
  )
}
