import { useEffect, useRef, useState } from 'react'
import { useLaunchConfig } from '../../practice/useLaunchConfig.ts'
import { setPracticeFocus } from '../../lib/practiceFocus.ts'
import { getMetronomeEngine, IDLE_SNAPSHOT, type TransportSnapshot } from '../rhythm-module/audio/engine.ts'
import { describeTempoMap } from '../rhythm-module/theory/tempo.ts'
import { ChordDiagram } from './ChordDiagram.tsx'
import { FunkGrid } from './FunkGrid.tsx'
import { FunkLayer } from './FunkLayer.tsx'
import { FunkLibrary } from './FunkLibrary.tsx'
import { FunkTools } from './FunkTools.tsx'
import { CATALOG, catalogGroove } from './theory/catalog.ts'
import { describeBar, cloneGroove, type EditTool, type FunkBar, type FunkGroove, type FunkStage } from './theory/model.ts'
import { buildFunkSpec, loopBounds, openingBpm, playhead, type FunkPlayback } from './theory/playback.ts'
import {
  loadFunkStore,
  saveFunkStore,
  workingGroove,
  type FunkSettings,
  type FunkStore,
} from './storage.ts'
import {
  MASTERY,
  cycle,
  emptyProgress,
  funkMix,
  omit,
  playbackFrom,
  setProgress,
  toggle,
} from './funkHelpers.ts'
import './funk.css'

export function FunkModule() {
  const launch = useLaunchConfig()
  const [store, setStore] = useState<FunkStore>(() => {
    const loaded = loadFunkStore()
    if (!launch.groove) return loaded
    return { ...loaded, settings: { ...loaded.settings, activeId: launch.groove } }
  })
  const [stage, setStage] = useState<FunkStage | 'saved'>(1)
  const [selectedBar, setSelectedBar] = useState(0)
  const [clipboard, setClipboard] = useState<FunkBar | null>(null)
  const [pausedTick, setPausedTick] = useState<number | null>(null)
  const [notice, setNotice] = useState('')
  const [snapshot, setSnapshot] = useState<TransportSnapshot>(IDLE_SNAPSHOT)
  const [recipe, setRecipe] = useState({ start: 50, step: 5, barsEach: 4, count: 5, fast: 80 })
  const [focus, setFocus] = useState(false)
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

  useEffect(() => {
    setPracticeFocus(focus)
    return () => setPracticeFocus(false)
  }, [focus])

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
    <section className={focus ? 'fk-page is-focus' : 'fk-page'} aria-label="Funk rhythm training">
      <div className="fk-layout">
        <FunkLibrary
          store={store}
          stage={stage}
          activeId={groove.id}
          onStage={setStage}
          onSelect={selectExercise}
          setStore={setStore}
        />

        <div className="fk-practice">
          <div className="fk-title-row">
            <div>
              <p className="fk-kicker">Stage {groove.stage}, level {groove.difficulty}</p>
              <h2>{groove.name}</h2>
            </div>
            <ChordDiagram shapeId={shownBar.chordId} root={shownBar.root} />
          </div>
          <p className="fk-coaching">{groove.coaching}</p>
          <p className="fk-pattern">{describeBar(shownBar)}</p>

          <div className="fk-transport">
            <button type="button" className="fk-play ui-btn ui-btn-primary" onClick={() => play(pausedTick === null)} disabled={playing}>
              {pausedTick !== null ? 'Resume' : 'Play'}
            </button>
            <button type="button" className="ui-btn" onClick={pause} disabled={!playing}>Pause</button>
            <button type="button" className="ui-btn" onClick={stop} disabled={!playing && pausedTick === null}>Stop</button>
            <label>
              BPM
              <input type="number" min={20} max={300} value={store.settings.bpm} onChange={(event) => patchSettings({ bpm: Number(event.target.value) })} />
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

          <p className="fk-position" aria-live="polite">{position}</p>
          <div className="fk-transport">
            <button type="button" className="ui-btn" aria-pressed={focus} onClick={() => setFocus((value) => !value)}>
              {focus ? 'Exit focus' : 'Focus'}
            </button>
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
            <FunkLayer label="Click" on={store.settings.layers.click} volume={store.settings.volumes.click} onToggle={(click) => patchSettings({ layers: { ...store.settings.layers, click } })} onVolume={(value) => patchSettings({ volumes: { ...store.settings.volumes, click: value } })} />
            <FunkLayer label="Chords" on={store.settings.layers.chord} volume={store.settings.volumes.chord} onToggle={(chord) => patchSettings({ layers: { ...store.settings.layers, chord } })} onVolume={(value) => patchSettings({ volumes: { ...store.settings.volumes, chord: value } })} />
            <FunkLayer label="Mutes" on={store.settings.layers.mute} volume={store.settings.volumes.mute} onToggle={(mute) => patchSettings({ layers: { ...store.settings.layers, mute } })} onVolume={(value) => patchSettings({ volumes: { ...store.settings.volumes, mute: value } })} />
            <FunkLayer label="Accents" on={store.settings.layers.accent} volume={store.settings.volumes.accent} onToggle={(accent) => patchSettings({ layers: { ...store.settings.layers, accent } })} onVolume={(value) => patchSettings({ volumes: { ...store.settings.volumes, accent: value } })} />
            <label>
              Master
              <input type="range" min={0} max={1} step={0.01} value={store.settings.volumes.master} onChange={(event) => patchSettings({ volumes: { ...store.settings.volumes, master: Number(event.target.value) } })} />
            </label>
          </div>

          <FunkTools
            store={store}
            groove={groove}
            progress={progress}
            recipe={recipe}
            notice={notice}
            fileRef={fileRef}
            setStore={setStore}
            setNotice={setNotice}
            setStage={setStage}
            setRecipe={setRecipe}
            setSelectedBar={setSelectedBar}
            patchSettings={patchSettings}
            edit={edit}
            saveCopy={saveCopy}
          />
        </div>
      </div>
    </section>
  )
}
