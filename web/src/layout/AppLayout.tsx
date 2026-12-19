import { useEffect, useId, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { getMetronomeEngine } from '../modules/rhythm-module/audio/engine.ts'
import { getToneBench } from '../modules/ear-module/audio/tones.ts'
import { getPracticeFocus, subscribePracticeFocus } from '../lib/practiceFocus.ts'
import { getStudyMode, subscribeStudyMode } from '../lib/studyMode.ts'
import { applyTheme, getTheme, setTheme, subscribeTheme, type ThemePreference } from '../lib/theme.ts'
import './shell.css'

const NAV = [
  { group: 'Overview', to: '/', label: 'Dashboard', end: true, mark: 'D' },
  { group: 'Learn', to: '/theory', label: 'Theory', end: false, mark: 'T' },
  { group: 'Explore', to: '/fretboard', label: 'Fretboard', end: false, mark: 'F' },
  { group: 'Explore', to: '/triads', label: 'Triads', end: false, mark: 'C' },
  { group: 'Explore', to: '/arpeggios', label: 'Arpeggios', end: false, mark: 'A' },
  { group: 'Practice', to: '/metronome', label: 'Metronome', end: false, mark: 'M' },
  { group: 'Practice', to: '/funk', label: 'Funk rhythm', end: false, mark: 'R' },
  { group: 'Practice', to: '/ear', label: 'Ear training', end: false, mark: 'E' },
] as const

const TEXT_KEY = 'unfret.text-size'
const NAV_KEY = 'unfret.nav-collapsed'
const TEXT_SIZES = [
  { id: '16', label: 'Default' },
  { id: '18', label: 'Large' },
  { id: '20', label: 'Larger' },
] as const

function storedTextSize(): string {
  try {
    const value = localStorage.getItem(TEXT_KEY)
    if (value === '16' || value === '18' || value === '20') return value
  } catch {
    /* ignore */
  }
  return '16'
}

function applyTextSize(size: string) {
  document.documentElement.style.fontSize = `${size}px`
}

function pageName(pathname: string): string {
  if (pathname.startsWith('/theory')) return 'Theory'
  if (pathname.startsWith('/fretboard')) return 'Fretboard'
  if (pathname.startsWith('/triads')) return 'Triads'
  if (pathname.startsWith('/arpeggios')) return 'Arpeggios'
  if (pathname.startsWith('/metronome')) return 'Metronome'
  if (pathname.startsWith('/funk')) return 'Funk rhythm'
  if (pathname.startsWith('/ear')) return 'Ear training'
  return 'Dashboard'
}

export function AppLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const settingsId = useId()
  const [studyMode, setStudyModeState] = useState(getStudyMode)
  const [focusMode, setFocusMode] = useState(getPracticeFocus)
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(NAV_KEY) === '1'
    } catch {
      return false
    }
  })
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [sheet, setSheet] = useState<'explore' | 'practice' | 'more' | null>(null)
  const [theme, setThemeState] = useState<ThemePreference>(getTheme)
  const [textSize, setTextSize] = useState(storedTextSize)
  const [count, setCount] = useState(0)
  const [audioLabel, setAudioLabel] = useState<string | null>(null)

  useEffect(() => {
    applyTheme()
    applyTextSize(storedTextSize())
    return subscribeStudyMode(() => setStudyModeState(getStudyMode()))
  }, [])

  useEffect(() => subscribePracticeFocus(() => setFocusMode(getPracticeFocus())), [])
  useEffect(() => subscribeTheme(() => setThemeState(getTheme())), [])

  useEffect(() => {
    const engine = getMetronomeEngine()
    const tones = getToneBench()
    let metro = false
    let tone = false
    const paint = () => {
      if (metro) setAudioLabel('Metronome is playing')
      else if (tone) setAudioLabel('Ear-training audio is playing')
      else setAudioLabel(null)
    }
    const stopMetro = engine.subscribe((snapshot) => {
      metro = snapshot.playing
      paint()
    })
    const stopTone = tones.subscribe((playing) => {
      tone = playing
      paint()
    })
    return () => {
      stopMetro()
      stopTone()
    }
  }, [])

  const [sheetPath, setSheetPath] = useState(location.pathname)
  if (sheetPath !== location.pathname) {
    setSheetPath(location.pathname)
    setSheet(null)
  }

  function chooseTheme(next: ThemePreference) {
    setTheme(next)
    setThemeState(next)
  }

  function chooseText(size: string) {
    setTextSize(size)
    applyTextSize(size)
    try {
      localStorage.setItem(TEXT_KEY, size)
    } catch {
      /* ignore */
    }
  }

  function toggleCollapsed() {
    setCollapsed((value) => {
      const next = !value
      try {
        localStorage.setItem(NAV_KEY, next ? '1' : '0')
      } catch {
        /* ignore */
      }
      return next
    })
  }

  function stopAudio() {
    getMetronomeEngine().stop()
    getToneBench().stop()
  }

  const exploreActive =
    location.pathname.startsWith('/fretboard') ||
    location.pathname.startsWith('/triads') ||
    location.pathname.startsWith('/arpeggios')
  const practiceActive =
    location.pathname.startsWith('/metronome') ||
    location.pathname.startsWith('/funk') ||
    location.pathname.startsWith('/ear')

  const shellClass = [
    'app-shell',
    studyMode ? 'is-study' : '',
    focusMode ? 'is-focus' : '',
    collapsed ? 'is-collapsed' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={shellClass}>
      <aside className="app-side" aria-label="Primary">
        <NavLink to="/" className="app-brand brand-serif" end>
          Fretwise
        </NavLink>
        {NAV.map((item, index) => {
          const label = index === 0 || NAV[index - 1]?.group !== item.group ? item.group : null
          return (
            <span key={item.to}>
              {label ? <span className="app-side-label">{label}</span> : null}
              <NavLink
                to={item.to}
                end={item.end}
                data-mark={item.mark}
                className={({ isActive }) => (isActive ? 'app-side-link is-active' : 'app-side-link')}
              >
                <span>{item.label}</span>
              </NavLink>
            </span>
          )
        })}
        <span className="app-side-label">Personal</span>
        <button type="button" className="app-side-link" data-mark="S" onClick={() => setSettingsOpen(true)}>
          <span>Settings</span>
        </button>
      </aside>

      <div className="app-maincol">
        <header className="app-top">
          <button type="button" className="app-icon-btn app-collapse" onClick={toggleCollapsed} aria-pressed={collapsed}>
            {collapsed ? 'Expand' : 'Collapse'}
          </button>
          <NavLink to="/" className="app-brand brand-serif" end>
            Fretwise
          </NavLink>
          <span className="app-crumb">{pageName(location.pathname)}</span>
          <div className="app-top-actions">
            <button
              type="button"
              className="app-text-btn"
              aria-expanded={settingsOpen}
              aria-controls={settingsId}
              onClick={() => setSettingsOpen((value) => !value)}
            >
              Settings
            </button>
          </div>
        </header>

        {audioLabel ? (
          <div className="app-audio" role="status">
            <span>{audioLabel}</span>
            <button type="button" onClick={stopAudio}>
              Stop
            </button>
          </div>
        ) : null}

        <main className="app-content">
          <Outlet />
        </main>
      </div>

      <nav className="app-tabbar" aria-label="Primary">
        <NavLink to="/" end className={({ isActive }) => (isActive ? 'app-tab-item is-active' : 'app-tab-item')}>
          Home
        </NavLink>
        <NavLink to="/theory" className={({ isActive }) => (isActive ? 'app-tab-item is-active' : 'app-tab-item')}>
          Learn
        </NavLink>
        <button
          type="button"
          className={exploreActive || sheet === 'explore' ? 'app-tab is-active' : 'app-tab'}
          aria-expanded={sheet === 'explore'}
          onClick={() => setSheet((value) => (value === 'explore' ? null : 'explore'))}
        >
          Explore
        </button>
        <button
          type="button"
          className={practiceActive || sheet === 'practice' ? 'app-tab is-active' : 'app-tab'}
          aria-expanded={sheet === 'practice'}
          onClick={() => setSheet((value) => (value === 'practice' ? null : 'practice'))}
        >
          Practice
        </button>
        <button
          type="button"
          className={sheet === 'more' ? 'app-tab is-active' : 'app-tab'}
          aria-expanded={sheet === 'more'}
          onClick={() => setSheet((value) => (value === 'more' ? null : 'more'))}
        >
          More
        </button>
      </nav>

      {sheet === 'explore' ? (
        <div className="app-sheet" role="menu">
          <NavLink to="/fretboard" className={({ isActive }) => (isActive ? 'is-active' : '')}>
            Fretboard explorer
          </NavLink>
          <NavLink to="/triads" className={({ isActive }) => (isActive ? 'is-active' : '')}>
            Triad explorer
          </NavLink>
          <NavLink to="/arpeggios" className={({ isActive }) => (isActive ? 'is-active' : '')}>
            Arpeggios
          </NavLink>
        </div>
      ) : null}
      {sheet === 'practice' ? (
        <div className="app-sheet" role="menu">
          <NavLink to="/metronome" className={({ isActive }) => (isActive ? 'is-active' : '')}>
            Metronome
          </NavLink>
          <NavLink to="/funk" className={({ isActive }) => (isActive ? 'is-active' : '')}>
            Funk rhythm
          </NavLink>
          <NavLink to="/ear" className={({ isActive }) => (isActive ? 'is-active' : '')}>
            Ear training and tuning
          </NavLink>
        </div>
      ) : null}
      {sheet === 'more' ? (
        <div className="app-sheet" role="menu">
          <button
            type="button"
            onClick={() => {
              setSheet(null)
              setSettingsOpen(true)
            }}
          >
            Settings
          </button>
          <button type="button" onClick={() => navigate('/funk')}>
            Saved funk grooves
          </button>
        </div>
      ) : null}

      {settingsOpen ? (
        <>
          <button type="button" className="app-dialog-backdrop" aria-label="Close settings" onClick={() => setSettingsOpen(false)} />
          <div id={settingsId} className="app-dialog" role="dialog" aria-modal="true" aria-labelledby={`${settingsId}-title`}>
            <div className="app-dialog-head">
              <h2 id={`${settingsId}-title`}>Settings</h2>
              <button type="button" className="app-text-btn" onClick={() => setSettingsOpen(false)}>
                Close
              </button>
            </div>
            <div className="app-setting">
              <p>Theme</p>
              <div className="app-choice" role="radiogroup" aria-label="Theme">
                {(['system', 'light', 'dark'] as const).map((item) => (
                  <button
                    key={item}
                    type="button"
                    role="radio"
                    aria-checked={theme === item}
                    className={theme === item ? 'is-active' : ''}
                    onClick={() => chooseTheme(item)}
                  >
                    {item === 'system' ? 'Auto' : item === 'light' ? 'Light' : 'Dark'}
                  </button>
                ))}
              </div>
            </div>
            <div className="app-setting">
              <p>Text size</p>
              <div className="app-choice" role="radiogroup" aria-label="Text size">
                {TEXT_SIZES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={textSize === item.id}
                    className={textSize === item.id ? 'is-active' : ''}
                    onClick={() => chooseText(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="app-setting">
              <p>Session counter</p>
              <div className="app-counter">
                <button type="button" onClick={() => setCount((value) => Math.max(0, value - 1))} aria-label="Decrease count">
                  −
                </button>
                <strong>{count}</strong>
                <button type="button" onClick={() => setCount((value) => value + 1)} aria-label="Increase count">
                  +
                </button>
                <button type="button" onClick={() => setCount(0)}>
                  Reset
                </button>
              </div>
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}
