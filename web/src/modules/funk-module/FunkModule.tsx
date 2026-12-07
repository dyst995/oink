import { useEffect, useRef, useState } from 'react'
import { getMetronomeEngine, IDLE_SNAPSHOT, type TransportSnapshot } from '../rhythm-module/audio/engine.ts'
import type { Mix } from '../rhythm-module/audio/sounds.ts'
import { describeTempoMap, type TempoSpan } from '../rhythm-module/theory/tempo.ts'
import { ChordDiagram } from './ChordDiagram.tsx'
import { FunkGrid } from './FunkGrid.tsx'
import { CATALOG, STAGES, catalogGroove } from './theory/catalog.ts'
import { DEFAULT_GENERATE, generateGroove, type GenerateOptions } from './theory/generate.ts'
import { describeBar, cloneGroove, blankGroove, GROOVE_FILE_KIND, type EditTool, type FunkBar, type FunkGroove, type FunkStage, type Mastery } from './theory/model.ts'
import { buildFunkSpec, loopBounds, openingBpm, playhead, type FunkPlayback } from './theory/playback.ts'
import { beginnerLadder, oneTempoPerBar, spansFromRecipe } from './theory/tempoPlan.ts'
import {
  loadFunkStore,
  normalizeGroove,
  saveFunkStore,
  workingGroove,
  type ExerciseProgress,
  type FunkSettings,
  type FunkStore,
} from './storage.ts'
import './funk.css'

const MASTERY: Mastery[] = ['learning', 'practicing', 'comfortable', 'mastered']

export function FunkModule() {
  const [store, setStore] = useState<FunkStore>(loadFunkStore)
  const [stage, setStage] = useState<FunkStage | 'saved'>(1)
  const [selectedBar, setSelectedBar] = useState(0)
  const [clipboard, setClipboard] = useState<FunkBar | null>(null)
  const [pausedTick, setPausedTick] = useState<number | null>(null)
  const [notice, setNotice] = useState('')
  const [snapshot, setSnapshot] = useState<TransportSnapshot>(IDLE_SNAPSHOT)
  const [recipe, setRecipe] = useState({ start: 50, step: 5, barsEach: 4, count: 5, fast: 80 })
  const storeRef = useRef(store)
  const grooveRef = useRef<FunkGroove | null>(null)
  const countInRef = useRef(store.settings.countInBars)
  const lastPlayBar = useRef(-1)
  const sessionRef = useRef({ bars: 0, reps: 0, id: '', name: '', bpm: store.settings.bpm })
  const fileRef = useRef<HTMLInputElement>(null)
  const actions = useRef({ play: (_fromStart: boolean) => {}, pause: () => {} })

  const groove = workingGroove(store) ?? catalogGroove('muted-eighths')
  const [runCountIn, setRunCountIn] = useState(store.settings.countInBars)

  useEffect(() => {
    saveFunkStore(store)
  }, [store])

  useEffect(() => {
    const engine = getMetronomeEngine()
    engine.setMix(funkMix(store.settings))
  }, [store.settings])

  useEffect(() => {
    const engine = getMetronomeEngine()
    const unsub = engine.subscribe(setSnapshot, true)
    return () => {
      unsub()
      engine.stop()
    }
  }, [])

  useEffect(() => {
    if (!snapshot.playing || snapshot.waiting || snapshot.countIn || !grooveRef.current) return
    const playBar = snapshot.bar - countInRef.current
    if (playBar < 0 || playBar === lastPlayBar.current) return
    const previous = lastPlayBar.current
    const span = loopBounds(grooveRef.current, storeRef.current.settings.loopStart, storeRef.current.settings.loopEnd).span
    if (previous < 0) sessionRef.current.bars += 1
    else if (playBar > previous) sessionRef.current.bars += playBar - previous
    const cycle = Math.floor(playBar / span)
    const previousCycle = previous < 0 ? -1 : Math.floor(previous / span)
    if (cycle > previousCycle) sessionRef.current.reps += cycle - previousCycle
    sessionRef.current.bpm = snapshot.bpm
    lastPlayBar.current = playBar
  }, [snapshot])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== ' ' || event.repeat) return
      const target = event.target
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return
      if (target instanceof HTMLButtonElement) return
      event.preventDefault()
      if (getMetronomeEngine().snapshot().playing) actions.current.pause()
      else actions.current.play(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function read(): FunkPlayback {
    const current = storeRef.current
    const live = grooveRef.current ?? CATALOG[0]
    return playbackFrom(current.settings, live)
  }

  function commit() {
    const session = sessionRef.current
    if (session.bars <= 0 || !session.id) return
    const entry = { ...session, at: new Date().toISOString() }
    session.bars = 0
    session.reps = 0
    lastPlayBar.current = -1
    setStore((current) => {
      const prev = current.progress[entry.id] ?? emptyProgress(entry.bpm)
      return {
        ...current,
        progress: {
          ...current.progress,
          [entry.id]: {
            ...prev,
            reps: prev.reps + entry.reps,
            bars: prev.bars + entry.bars,
            lastAt: entry.at,
          },
        },
        history: [...current.history, { at: entry.at, id: entry.id, name: entry.name, bars: entry.bars, reps: entry.reps, bpm: entry.bpm }].slice(-40),
      }
    })
  }

  function play(fromStart: boolean) {
    const live = grooveRef.current
    if (!live) return
    const from = fromStart ? 0 : (pausedTick ?? 0)
    if (from === 0) {
      lastPlayBar.current = -1
      sessionRef.current = { bars: 0, reps: 0, id: live.id, name: live.name, bpm: storeRef.current.settings.bpm }
    }
    countInRef.current = storeRef.current.settings.countInBars
    setRunCountIn(storeRef.current.settings.countInBars)
    const bpm = from === 0 ? openingBpm(read()) : getMetronomeEngine().snapshot().bpm || storeRef.current.settings.bpm
    setPausedTick(null)
    const engine = getMetronomeEngine()
    engine.setMix(funkMix(storeRef.current.settings))
    engine.start(buildFunkSpec(read), bpm, commit, from)
  }

  function pause() {
    const tick = getMetronomeEngine().pause()
    if (tick !== null) setPausedTick(tick)
  }

  function stop() {
    setPausedTick(null)
    getMetronomeEngine().stop()
  }

  useEffect(() => {
    storeRef.current = store
    grooveRef.current = groove
    actions.current = { play, pause }
  })

  function patchSettings(patch: Partial<FunkSettings>) {
    setStore((current) => ({ ...current, settings: { ...current.settings, ...patch } }))
  }

  function edit(mutate: (groove: FunkGroove) => void) {
    setStore((current) => {
      const next = workingGroove(current)
      if (!next) return current
      mutate(next)
      return { ...current, drafts: { ...current.drafts, [next.id]: next } }
    })
  }

  function selectExercise(id: string) {
    stop()
    setSelectedBar(0)
    setStore((current) => {
      const next = workingGroove(current, id)
      const end = Math.max(0, (next?.bars.length ?? 1) - 1)
      return { ...current, settings: { ...current.settings, activeId: id, loopStart: 0, loopEnd: end } }
    })
  }

  function saveCopy() {
    const current = grooveRef.current
    if (!current) return
    const saved = cloneGroove(current)
    const existing = saved.custom && store.custom.some((item) => item.id === saved.id)
    if (existing) {
      setStore((state) => ({
        ...state,
        custom: state.custom.map((item) => (item.id === saved.id ? { ...saved, custom: true } : item)),
        drafts: omit(state.drafts, saved.id),
      }))
      setNotice(`Saved “${saved.name}”.`)
      return
    }
    saved.id = `custom-${Date.now()}`
    saved.custom = true
    saved.collection = saved.collection === 'Curriculum' ? 'My grooves' : saved.collection
    setStore((state) => ({
      ...state,
      custom: [saved, ...state.custom].slice(0, 40),
      drafts: omit(state.drafts, current.id),
      settings: { ...state.settings, activeId: saved.id },
    }))
    setStage('saved')
    setNotice(`Saved “${saved.name}” in ${saved.collection}.`)
  }

  if (!groove) return null
  const progress = store.progress[groove.id] ?? emptyProgress(store.settings.bpm)
  const bounds = loopBounds(groove, store.settings.loopStart, store.settings.loopEnd)
  const playing = snapshot.playing
  const playBar = snapshot.countIn ? -1 : snapshot.bar - runCountIn
  const head = playing && !snapshot.waiting && playBar >= 0 ? playhead(playBar, groove, store.settings.loopStart, store.settings.loopEnd) : null
  const shownBar = groove.bars[Math.min(selectedBar, groove.bars.length - 1)] ?? groove.bars[0]
  const listed = stage === 'saved' ? store.custom : CATALOG.filter((item) => item.stage === stage)
  const syllable = ['1', 'e', '&', 'a'][snapshot.slotInBeat] ?? ''
  const pass = head ? Math.floor(playBar / bounds.span) + 1 : 1
  const position = !playing
    ? pausedTick !== null
      ? 'Paused'
      : 'Stopped'
    : snapshot.waiting
      ? 'Get ready'
      : snapshot.countIn
        ? `Count-in · beat ${snapshot.beat + 1} · ${syllable} · ${snapshot.bpm} BPM`
        : `Bar ${head ? head.barIndex + 1 : 1} · beat ${snapshot.beat + 1} · ${syllable} · ${snapshot.bpm} BPM · pass ${pass}`

  return (
    <section className="fk-page" aria-label="Funk rhythm training">
      <header className="fk-hero">
        <p className="fk-kicker">Practice</p>
        <h1>Funk rhythm</h1>
        <p>
          Strum on every subdivision. C is a sounded stroke, X is a mute, – is a silent stroke, S lets the last sound ring, and &gt; is an accent. Downstrokes and upstrokes stay in place even when you miss the strings.
        </p>
      </header>

      <div className="fk-layout">
        <aside className="fk-library" aria-label="Exercise library">
          <div className="fk-stage-row" role="tablist" aria-label="Stages">
            {STAGES.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={stage === item.id}
                className={stage === item.id ? 'fk-chip is-active' : 'fk-chip'}
                onClick={() => setStage(item.id)}
              >
                {item.id}. {item.title}
              </button>
            ))}
            <button type="button" role="tab" aria-selected={stage === 'saved'} className={stage === 'saved' ? 'fk-chip is-active' : 'fk-chip'} onClick={() => setStage('saved')}>
              Saved
            </button>
          </div>
          <p className="fk-help">{stage === 'saved' ? 'Grooves you saved in this browser.' : STAGES[stage - 1]?.blurb}</p>
          <div className="fk-exercise-list">
            {listed.length === 0 ? <p className="fk-help">Nothing saved yet. Edit a pattern and choose Save.</p> : null}
            {listed.map((item) => {
              const mark = store.progress[item.id]
              return (
                <div key={item.id} className={item.id === groove.id ? 'fk-exercise is-active' : 'fk-exercise'}>
                  <button type="button" className="fk-exercise-main" onClick={() => selectExercise(item.id)} aria-current={item.id === groove.id ? 'true' : undefined}>
                    <span>{item.name}</span>
                    <small>
                      Level {item.difficulty}
                      {mark?.status ? ` · ${mark.status}` : ''}
                      {mark?.favorite ? ' · favorite' : ''}
                    </small>
                  </button>
                  <button
                    type="button"
                    className={mark?.favorite ? 'fk-star is-on' : 'fk-star'}
                    aria-pressed={mark?.favorite === true}
                    aria-label={mark?.favorite ? `Remove ${item.name} from favorites` : `Favorite ${item.name}`}
                    onClick={() => setProgress(setStore, item.id, { favorite: !mark?.favorite }, store.settings.bpm)}
                  >
                    ★
                  </button>
                </div>
              )
            })}
          </div>
        </aside>

        <div className="fk-practice">
          <div className="fk-title-row">
            <div>
              <p className="fk-kicker">Stage {groove.stage} · level {groove.difficulty}</p>
              <h2>{groove.name}</h2>
              <p>{groove.summary}</p>
            </div>
            <ChordDiagram shapeId={shownBar.chordId} root={shownBar.root} />
          </div>
          <p className="fk-coaching">{groove.coaching}</p>
          <p className="fk-pattern">{describeBar(shownBar)}</p>
          {groove.tab ? <pre className="fk-tab">{groove.tab}</pre> : null}

          <div className="fk-status" role="group" aria-label="Your progress on this exercise">
            {MASTERY.map((status) => (
              <button
                key={status}
                type="button"
                className={progress.status === status ? 'fk-chip is-active' : 'fk-chip'}
                aria-pressed={progress.status === status}
                onClick={() => setProgress(setStore, groove.id, { status }, store.settings.bpm)}
              >
                {status}
              </button>
            ))}
            <label>
              Comfortable BPM
              <input
                type="number"
                min={20}
                max={300}
                value={progress.comfortableBpm}
                onChange={(event) => setProgress(setStore, groove.id, { comfortableBpm: Number(event.target.value) }, store.settings.bpm)}
              />
            </label>
            <label>
              Clean BPM
              <input
                type="number"
                min={20}
                max={300}
                value={progress.cleanBpm}
                onChange={(event) => setProgress(setStore, groove.id, { cleanBpm: Number(event.target.value) }, store.settings.bpm)}
              />
            </label>
          </div>

          <FunkGrid
            groove={groove}
            tool={store.settings.tool}
            selectedBar={Math.min(selectedBar, groove.bars.length - 1)}
            currentSlot={playing && !snapshot.waiting ? snapshot.slotInBar % 16 : -1}
            currentBar={head?.barIndex ?? null}
            canPaste={clipboard !== null}
            onTool={(tool: EditTool) => patchSettings({ tool })}
            onSelectBar={setSelectedBar}
            onCell={(barIndex, cellIndex) => {
              edit((next) => {
                const cell = next.bars[barIndex]?.cells[cellIndex]
                if (!cell) return
                if (storeRef.current.settings.tool === 'accent') next.bars[barIndex].cells[cellIndex] = toggle(cell)
                else if (storeRef.current.settings.tool === 'lock') cell.locked = !cell.locked
                else next.bars[barIndex].cells[cellIndex] = cycle(cell)
              })
            }}
            onLockBar={(barIndex) => edit((next) => {
              const bar = next.bars[barIndex]
              if (bar) bar.locked = !bar.locked
            })}
            onChord={(barIndex, chordId, root) => edit((next) => {
              const bar = next.bars[barIndex]
              if (!bar) return
              bar.chordId = chordId
              bar.root = root
            })}
            onDuplicate={(barIndex) => edit((next) => {
              if (next.bars.length >= 8) return
              next.bars.splice(barIndex + 1, 0, cloneGroove({ ...next, bars: [next.bars[barIndex]] }).bars[0])
            })}
            onRemove={(barIndex) => edit((next) => {
              if (next.bars.length <= 1) return
              next.bars.splice(barIndex, 1)
            })}
            onCopy={(barIndex) => {
              const bar = groove.bars[barIndex]
              if (bar) setClipboard(structuredClone(bar))
            }}
            onPaste={(barIndex) => {
              if (!clipboard) return
              edit((next) => {
                const bar = next.bars[barIndex]
                if (!bar || bar.locked) return
                next.bars[barIndex] = { ...structuredClone(clipboard), locked: false }
              })
            }}
          />

          <p className="fk-position" aria-live="polite">{position}</p>
          <div className="fk-transport">
            <button type="button" className="fk-play" onClick={() => play(pausedTick === null)} disabled={playing}>
              {pausedTick !== null ? 'Resume' : 'Play'}
            </button>
            <button type="button" onClick={pause} disabled={!playing}>Pause</button>
            <button type="button" onClick={stop} disabled={!playing && pausedTick === null}>Stop</button>
            <label>
              BPM
              <input type="number" min={20} max={300} value={store.settings.bpm} onChange={(event) => patchSettings({ bpm: Number(event.target.value) })} />
            </label>
            <label>
              Count-in
              <select value={store.settings.countInBars} onChange={(event) => patchSettings({ countInBars: Number(event.target.value) })}>
                <option value={0}>None</option>
                <option value={1}>1 bar</option>
                <option value={2}>2 bars</option>
                <option value={3}>3 bars</option>
                <option value={4}>4 bars</option>
              </select>
            </label>
            <label>
              Repetitions
              <input
                type="number"
                min={0}
                max={99}
                value={store.settings.repetitions}
                onChange={(event) => patchSettings({ repetitions: Number(event.target.value) })}
              />
            </label>
            <label>
              Click
              <select value={store.settings.click} onChange={(event) => patchSettings({ click: event.target.value as FunkSettings['click'] })}>
                <option value="quarter">Quarter notes</option>
                <option value="eighth">Eighth notes</option>
                <option value="sixteenth">Sixteenth notes</option>
              </select>
            </label>
            <label className="fk-check">
              <input type="checkbox" checked={store.settings.accentDownbeat} onChange={(event) => patchSettings({ accentDownbeat: event.target.checked })} />
              Accent beat 1
            </label>
            <label className="fk-check">
              <input type="checkbox" checked={store.settings.accentBackbeat} onChange={(event) => patchSettings({ accentBackbeat: event.target.checked })} />
              Accent beats 2 and 4
            </label>
            <label>
              Loop from
              <input type="number" min={1} max={groove.bars.length} value={bounds.start + 1} onChange={(event) => patchSettings({ loopStart: Number(event.target.value) - 1 })} />
            </label>
            <label>
              through
              <input type="number" min={bounds.start + 1} max={groove.bars.length} value={bounds.end + 1} onChange={(event) => patchSettings({ loopEnd: Number(event.target.value) - 1 })} />
            </label>
          </div>
          <p className="fk-help">
            {store.settings.repetitions === 0 ? 'Loops until you stop.' : `Stops after ${store.settings.repetitions} time${store.settings.repetitions === 1 ? '' : 's'} through bars ${bounds.start + 1}–${bounds.end + 1}.`}{' '}
            Space starts and pauses when you are not typing in a field. {store.settings.tempo.kind === 'bars' ? describeTempoMap(store.settings.tempo.spans, store.settings.tempo.loop, store.settings.bpm) : `One tempo at ${store.settings.bpm} BPM.`}
          </p>

          <div className="fk-volumes">
            <Layer label="Click" on={store.settings.layers.click} volume={store.settings.volumes.click} onToggle={(click) => patchSettings({ layers: { ...store.settings.layers, click } })} onVolume={(value) => patchSettings({ volumes: { ...store.settings.volumes, click: value } })} />
            <Layer label="Chords" on={store.settings.layers.chord} volume={store.settings.volumes.chord} onToggle={(chord) => patchSettings({ layers: { ...store.settings.layers, chord } })} onVolume={(value) => patchSettings({ volumes: { ...store.settings.volumes, chord: value } })} />
            <Layer label="Mutes" on={store.settings.layers.mute} volume={store.settings.volumes.mute} onToggle={(mute) => patchSettings({ layers: { ...store.settings.layers, mute } })} onVolume={(value) => patchSettings({ volumes: { ...store.settings.volumes, mute: value } })} />
            <Layer label="Accents" on={store.settings.layers.accent} volume={store.settings.volumes.accent} onToggle={(accent) => patchSettings({ layers: { ...store.settings.layers, accent } })} onVolume={(value) => patchSettings({ volumes: { ...store.settings.volumes, accent: value } })} />
            <label>
              Master
              <input type="range" min={0} max={1} step={0.01} value={store.settings.volumes.master} onChange={(event) => patchSettings({ volumes: { ...store.settings.volumes, master: Number(event.target.value) } })} />
            </label>
          </div>

          <div className="fk-edit-row">
            <button
              type="button"
              onClick={() => {
                setStore((current) => {
                  const next = workingGroove(current)
                  if (!next || next.bars.length >= 8) return current
                  const coveredAll = current.settings.loopEnd >= next.bars.length - 1
                  const last = next.bars[next.bars.length - 1]
                  if (last) next.bars.push(structuredClone(last))
                  return {
                    ...current,
                    drafts: { ...current.drafts, [next.id]: next },
                    settings: coveredAll ? { ...current.settings, loopEnd: next.bars.length - 1 } : current.settings,
                  }
                })
              }}
              disabled={groove.bars.length >= 8}
            >
              Add bar
            </button>
            <button type="button" onClick={saveCopy}>Save</button>
            <button
              type="button"
              onClick={() => {
                setStore((current) => ({ ...current, drafts: omit(current.drafts, groove.id) }))
                setNotice('Reset to the saved pattern.')
              }}
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => {
                const created = blankGroove()
                setStore((current) => ({
                  ...current,
                  custom: [created, ...current.custom].slice(0, 40),
                  settings: { ...current.settings, activeId: created.id, loopStart: 0, loopEnd: 0 },
                }))
                setStage('saved')
                setSelectedBar(0)
              }}
            >
              New groove
            </button>
          </div>
          {notice ? <p className="fk-notice">{notice}</p> : null}

          <details className="fk-panel">
            <summary>Tempo sequence</summary>
            <div className="fk-stack">
              <div className="fk-tool-row">
                <button type="button" className={store.settings.tempo.kind === 'steady' ? 'fk-chip is-active' : 'fk-chip'} onClick={() => patchSettings({ tempo: { ...store.settings.tempo, kind: 'steady' } })}>
                  One tempo
                </button>
                <button type="button" className={store.settings.tempo.kind === 'bars' ? 'fk-chip is-active' : 'fk-chip'} onClick={() => patchSettings({ tempo: { ...store.settings.tempo, kind: 'bars' } })}>
                  Bar tempos
                </button>
              </div>
              <div className="fk-recipe">
                <label>Start<input type="number" min={20} max={300} value={recipe.start} onChange={(event) => setRecipe({ ...recipe, start: Number(event.target.value) })} /></label>
                <label>Step<input type="number" min={1} max={40} value={recipe.step} onChange={(event) => setRecipe({ ...recipe, step: Number(event.target.value) })} /></label>
                <label>Bars each<input type="number" min={1} max={16} value={recipe.barsEach} onChange={(event) => setRecipe({ ...recipe, barsEach: Number(event.target.value) })} /></label>
                <label>Steps<input type="number" min={1} max={12} value={recipe.count} onChange={(event) => setRecipe({ ...recipe, count: Number(event.target.value) })} /></label>
                <label>Fast<input type="number" min={20} max={300} value={recipe.fast} onChange={(event) => setRecipe({ ...recipe, fast: Number(event.target.value) })} /></label>
              </div>
              <div className="fk-tool-row">
                <button type="button" onClick={() => applySpans(patchSettings, store.settings, spansFromRecipe({ kind: 'ascending', ...recipe }, store.settings.bpm))}>Ascending</button>
                <button type="button" onClick={() => applySpans(patchSettings, store.settings, spansFromRecipe({ kind: 'descending', ...recipe }, store.settings.bpm))}>Descending</button>
                <button type="button" onClick={() => applySpans(patchSettings, store.settings, spansFromRecipe({ kind: 'pyramid', ...recipe }, store.settings.bpm))}>Pyramid</button>
                <button type="button" onClick={() => applySpans(patchSettings, store.settings, spansFromRecipe({ kind: 'alternating', slow: recipe.start, fast: recipe.fast, barsEach: recipe.barsEach, count: recipe.count }, store.settings.bpm))}>Alternating</button>
                <button type="button" onClick={() => applySpans(patchSettings, store.settings, beginnerLadder())}>50 to 70 ladder</button>
                <button type="button" onClick={() => applySpans(patchSettings, store.settings, oneTempoPerBar(groove.bars.length, store.settings.bpm))}>One tempo per bar</button>
              </div>
              <label className="fk-check">
                <input type="checkbox" checked={store.settings.tempo.loop} onChange={(event) => patchSettings({ tempo: { ...store.settings.tempo, loop: event.target.checked } })} />
                Repeat the progression
              </label>
              <ol className="fk-spans">
                {store.settings.tempo.spans.map((span, index) => (
                  <li key={index}>
                    <label>
                      Bars
                      <input
                        type="number"
                        min={1}
                        max={64}
                        value={span.bars}
                        onChange={(event) => patchSettings({ tempo: { ...store.settings.tempo, kind: 'bars', spans: replaceSpan(store.settings.tempo.spans, index, { bars: Number(event.target.value) }) } })}
                      />
                    </label>
                    <label>
                      BPM
                      <input
                        type="number"
                        min={20}
                        max={300}
                        value={span.bpm}
                        onChange={(event) => patchSettings({ tempo: { ...store.settings.tempo, kind: 'bars', spans: replaceSpan(store.settings.tempo.spans, index, { bpm: Number(event.target.value) }) } })}
                      />
                    </label>
                    <button type="button" onClick={() => patchSettings({ tempo: { ...store.settings.tempo, spans: store.settings.tempo.spans.filter((_, item) => item !== index) } })} disabled={store.settings.tempo.spans.length <= 1}>
                      Remove
                    </button>
                  </li>
                ))}
              </ol>
              <button
                type="button"
                onClick={() => patchSettings({ tempo: { ...store.settings.tempo, kind: 'bars', spans: [...store.settings.tempo.spans, { bars: 4, bpm: store.settings.bpm }] } })}
                disabled={store.settings.tempo.spans.length >= 24}
              >
                Add tempo
              </button>
            </div>
          </details>

          <details className="fk-panel">
            <summary>Generate a rhythm</summary>
            <GeneratorForm
              options={store.generator}
              onChange={(generator) => setStore((current) => ({ ...current, generator }))}
              onGenerate={(options) => {
                const next = generateGroove(options, groove)
                setStore((current) => ({ ...current, generator: options, drafts: { ...current.drafts, [next.id]: next } }))
                setNotice('Generated a new pattern in the unlocked cells.')
              }}
            />
          </details>

          <details className="fk-panel">
            <summary>Save, rename, import</summary>
            <div className="fk-stack">
              <label>
                Name
                <input value={groove.name} onChange={(event) => edit((next) => { next.name = event.target.value })} />
              </label>
              <label>
                Collection
                <input value={groove.collection} onChange={(event) => edit((next) => { next.collection = event.target.value })} />
              </label>
              <label>
                Notes
                <textarea rows={3} value={groove.coaching} onChange={(event) => edit((next) => { next.coaching = event.target.value })} />
              </label>
              <div className="fk-tool-row">
                <button type="button" onClick={() => download(`${slug(groove.name)}.json`, JSON.stringify({ kind: GROOVE_FILE_KIND, version: 1, groove, tempo: store.settings.tempo }, null, 2))}>
                  Export this groove
                </button>
                <button type="button" onClick={() => download('funk-grooves.json', JSON.stringify({ kind: GROOVE_FILE_KIND, version: 1, grooves: store.custom }, null, 2))} disabled={store.custom.length === 0}>
                  Export saved
                </button>
                <button type="button" onClick={() => fileRef.current?.click()}>Import</button>
                <input
                  ref={fileRef}
                  className="fk-visually-hidden"
                  type="file"
                  accept="application/json,.json"
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    event.target.value = ''
                    if (!file) return
                    void file.text().then((text) => importText(text, setStore, setNotice, setStage)).catch(() => setNotice('That file could not be read.'))
                  }}
                />
              </div>
            </div>
          </details>

          <details className="fk-panel">
            <summary>Practice log</summary>
            <p className="fk-help">
              {progress.bars} bars and {progress.reps} passes recorded. Mastery stays where you set it.
              {progress.lastAt ? ` Last session ${progress.lastAt.slice(0, 10)}.` : ''}
            </p>
            <ul className="fk-history">
              {store.history.slice().reverse().slice(0, 8).map((entry, index) => (
                <li key={`${entry.at}-${index}`}>
                  {entry.name}: {entry.bars} bars, {entry.reps} passes, {entry.bpm} BPM
                </li>
              ))}
            </ul>
            <button type="button" className="fk-chip" onClick={() => setStage('saved')}>
              Favorites live in Saved and on each exercise star.
            </button>
          </details>
        </div>
      </div>
    </section>
  )
}

function GeneratorForm({
  options,
  onChange,
  onGenerate,
}: {
  options: GenerateOptions
  onChange: (options: GenerateOptions) => void
  onGenerate: (options: GenerateOptions) => void
}) {
  function set<K extends keyof GenerateOptions>(key: K, value: GenerateOptions[K]) {
    onChange({ ...options, [key]: value })
  }
  return (
    <div className="fk-stack">
      <div className="fk-recipe">
        <label>Bars<input type="number" min={1} max={8} value={options.bars} onChange={(event) => set('bars', Number(event.target.value))} /></label>
        <label>
          Subdivision
          <select value={options.subdivision} onChange={(event) => set('subdivision', event.target.value === 'eighth' ? 'eighth' : 'sixteenth')}>
            <option value="eighth">Eighth notes</option>
            <option value="sixteenth">Sixteenth notes</option>
          </select>
        </label>
        <label>Difficulty<input type="number" min={1} max={5} value={options.difficulty} onChange={(event) => set('difficulty', clampLevel(Number(event.target.value)))} /></label>
        <label>Sounded<input type="range" min={0} max={1} step={0.05} value={options.chordDensity} onChange={(event) => set('chordDensity', Number(event.target.value))} /></label>
        <label>Muted<input type="range" min={0} max={1} step={0.05} value={options.muteDensity} onChange={(event) => set('muteDensity', Number(event.target.value))} /></label>
        <label>Rests<input type="range" min={0} max={1} step={0.05} value={options.restDensity} onChange={(event) => set('restDensity', Number(event.target.value))} /></label>
        <label>Accents<input type="range" min={0} max={1} step={0.05} value={options.accentDensity} onChange={(event) => set('accentDensity', Number(event.target.value))} /></label>
        <label>Syncopation<input type="range" min={0} max={1} step={0.05} value={options.syncopation} onChange={(event) => set('syncopation', Number(event.target.value))} /></label>
        <label>Repetition<input type="range" min={0} max={1} step={0.05} value={options.repetition} onChange={(event) => set('repetition', Number(event.target.value))} /></label>
        <label>Complexity<input type="range" min={0} max={1} step={0.05} value={options.complexity} onChange={(event) => set('complexity', Number(event.target.value))} /></label>
      </div>
      <div className="fk-tool-row">
        {(['chord', 'mute', 'rest', 'sustain'] as const).map((kind) => (
          <label key={kind} className="fk-check">
            <input
              type="checkbox"
              checked={options.allow[kind]}
              onChange={(event) => set('allow', { ...options.allow, [kind]: event.target.checked })}
            />
            {kind}
          </label>
        ))}
      </div>
      <div className="fk-tool-row">
        <button type="button" onClick={() => onGenerate(options)}>Generate</button>
        <button type="button" onClick={() => onGenerate({ ...options, seed: (options.seed + 1) % 1000000 })}>Shuffle</button>
        <button type="button" onClick={() => onChange(DEFAULT_GENERATE)}>Reset generator</button>
      </div>
      <p className="fk-help">Beginner difficulty repeats one cell across the bar. Higher difficulty and syncopation add offbeats and pushes across the bar line. Locked cells and locked bars stay.</p>
    </div>
  )
}

function Layer({
  label,
  on,
  volume,
  onToggle,
  onVolume,
}: {
  label: string
  on: boolean
  volume: number
  onToggle: (on: boolean) => void
  onVolume: (volume: number) => void
}) {
  return (
    <label className="fk-layer">
      <input type="checkbox" checked={on} onChange={(event) => onToggle(event.target.checked)} />
      {label}
      <input type="range" min={0} max={1} step={0.01} value={volume} onChange={(event) => onVolume(Number(event.target.value))} />
    </label>
  )
}

function playbackFrom(settings: FunkSettings, groove: FunkGroove): FunkPlayback {
  return {
    bpm: settings.bpm,
    countInBars: settings.countInBars,
    repetitions: settings.repetitions,
    click: settings.click,
    accentDownbeat: settings.accentDownbeat,
    accentBackbeat: settings.accentBackbeat,
    layers: settings.layers,
    tempo: settings.tempo,
    loopStart: settings.loopStart,
    loopEnd: settings.loopEnd,
    groove,
  }
}

function funkMix(settings: FunkSettings): Mix {
  return {
    master: settings.volumes.master,
    accent: settings.volumes.click,
    beat: settings.volumes.click,
    subdivision: Math.min(1, settings.volumes.click * 0.72),
    click: 'digital',
    chord: settings.volumes.chord,
    mute: settings.volumes.mute,
    funkAccent: settings.volumes.accent,
  }
}

function cycle(cell: FunkGroove['bars'][number]['cells'][number]) {
  const order = ['rest', 'mute', 'chord', 'sustain'] as const
  const articulation = order[(order.indexOf(cell.articulation) + 1) % order.length] ?? 'rest'
  return { ...cell, articulation, accent: articulation === 'chord' || articulation === 'mute' ? cell.accent : false }
}

function toggle(cell: FunkGroove['bars'][number]['cells'][number]) {
  if (cell.articulation !== 'chord' && cell.articulation !== 'mute') return { ...cell, accent: false }
  return { ...cell, accent: !cell.accent }
}

function emptyProgress(bpm: number): ExerciseProgress {
  return { status: 'learning', reps: 0, bars: 0, comfortableBpm: bpm, cleanBpm: bpm, favorite: false, lastAt: '' }
}

function setProgress(
  setStore: (update: (current: FunkStore) => FunkStore) => void,
  id: string,
  patch: Partial<ExerciseProgress>,
  bpm: number,
) {
  setStore((current) => {
    const prev = current.progress[id] ?? emptyProgress(bpm)
    const next = { ...prev, ...patch }
    if (patch.comfortableBpm != null) next.comfortableBpm = Math.min(300, Math.max(20, Math.round(patch.comfortableBpm) || prev.comfortableBpm))
    if (patch.cleanBpm != null) next.cleanBpm = Math.min(300, Math.max(20, Math.round(patch.cleanBpm) || prev.cleanBpm))
    return { ...current, progress: { ...current.progress, [id]: next } }
  })
}

function applySpans(patch: (settings: Partial<FunkSettings>) => void, settings: FunkSettings, spans: TempoSpan[]) {
  patch({ tempo: { ...settings.tempo, kind: 'bars', spans } })
}

function replaceSpan(spans: TempoSpan[], index: number, patch: Partial<TempoSpan>): TempoSpan[] {
  return spans.map((span, item) => (item === index ? { ...span, ...patch } : span))
}

function omit(drafts: Record<string, FunkGroove>, id: string): Record<string, FunkGroove> {
  const next = { ...drafts }
  delete next[id]
  return next
}

function slug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'funk-groove'
}

function download(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

function importText(
  text: string,
  setStore: (update: (current: FunkStore) => FunkStore) => void,
  setNotice: (notice: string) => void,
  setStage: (stage: FunkStage | 'saved') => void,
) {
  let parsed: unknown
  try {
    parsed = JSON.parse(text) as unknown
  } catch {
    setNotice('That file is not valid JSON.')
    return
  }
  const record = typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : null
  if (!record || record.kind !== GROOVE_FILE_KIND) {
    setNotice('That file is not a Fretwise funk groove.')
    return
  }
  const raw = Array.isArray(record.grooves) ? record.grooves : record.groove ? [record.groove] : []
  const grooves = raw.flatMap((item) => {
    const groove = normalizeGroove(item)
    if (!groove) return []
    return [{ ...groove, id: `custom-${Date.now()}-${Math.floor(Math.random() * 1000)}`, custom: true }]
  })
  if (!grooves.length) {
    setNotice('No grooves were found in that file.')
    return
  }
  setStore((current) => ({
    ...current,
    custom: [...grooves, ...current.custom].slice(0, 40),
    settings: { ...current.settings, activeId: grooves[0].id, loopStart: 0, loopEnd: Math.max(0, grooves[0].bars.length - 1) },
  }))
  setStage('saved')
  setNotice(`Imported ${grooves.length} groove${grooves.length === 1 ? '' : 's'}.`)
}

function clampLevel(value: number): GenerateOptions['difficulty'] {
  const level = Math.min(5, Math.max(1, Math.round(value) || 1))
  return level as GenerateOptions['difficulty']
}
