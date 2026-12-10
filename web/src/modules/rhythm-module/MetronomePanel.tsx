import { useState, useRef } from 'react'
import { BeatGrid } from './BeatGrid.tsx'
import { useTransport } from './MetronomeContext.tsx'
import { StaffNotation } from './StaffNotation.tsx'
import { usePracticeControls } from './usePracticeControls.ts'
import { useRhythmKeys } from './useRhythmKeys.ts'
import { getMetronomeEngine } from './audio/engine.ts'
import {
  beatGroups,
  beatTicks,
  beatUnitLabel,
  beatsPerBar,
  clampBpm,
  meterLabel,
  METER_PRESETS,
  signatureError,
  slotTicks,
  SUBDIVISION_PARTS,
  subdivisionName,
  type Denominator,
  type TimeSignature,
} from './theory/duration.ts'
import { accentMapFor, buildMetronomeSpec, type RhythmSettings, type TransitionPlan } from './theory/spec.ts'
import {
  createSequenceClock,
  describeSequence,
  sanitizeSteps,
  sequenceAtTick,
  subdivisionPlural,
  type SequenceStep,
} from './theory/subdivision.ts'
import { cycleAccent, notesPerBar } from './theory/grid.ts'
import { uniformPattern } from './theory/questions.ts'
import { gapSilent, placeInBar } from './theory/schedule.ts'
import { estimateLatency } from './theory/accuracy.ts'
import { bpmForBar, describeTempoMap, nextTempoStep, tempoAtBar, type TempoSpan } from './theory/tempo.ts'

export function MetronomePanel() {
  const practice = usePracticeControls()
  const { settings, update, read, playing, start, stop, tapTempo, changeBpm } = practice
  const [calibrating, setCalibrating] = useState(false)
  const [calibrationNote, setCalibrationNote] = useState('')
  const calibrationTaps = useRef<number[]>([])

  function play(maxBars?: number | null, onEnded?: () => void) {
    const snapshot = read()
    const clock = snapshot.transition.mode === 'steady'
      ? null
      : createSequenceClock({
          signature: snapshot.signature,
          countInBars: snapshot.countInBars,
          readSteps: () => read().transition.steps,
          readLoop: () => read().transition.mode === 'continuous',
        })
    return start(buildMetronomeSpec(read, {
      maxBars,
      partsAt: clock ? (tick) => clock.partsAtTick(tick) : undefined,
    }), onEnded)
  }

  function setTransition(transition: TransitionPlan) {
    update({ transition })
    if (playing) play()
  }

  function calibrate() {
    const snapshot = read()
    calibrationTaps.current = []
    setCalibrating(true)
    setCalibrationNote('Tap along with the clicks.')
    play(1, () => {
      const beat = beatTicks(snapshot.signature)
      const originTick = snapshot.countInBars * beatsPerBar(snapshot.signature) * beat
      const origin = getMetronomeEngine().timeOfTick(originTick)
      if (origin === null) {
        setCalibrationNote('Play the clicks again and tap each one.')
        setCalibrating(false)
        return
      }
      const beatMs = (60 / snapshot.bpm) * 1000
      const pairs = calibrationTaps.current.map((tap) => {
        const elapsed = (tap - origin) * 1000
        const nearest = Math.round(elapsed / beatMs) * beatMs
        return { clickMs: nearest, tapMs: elapsed }
      })
      const latency = estimateLatency(pairs)
      setCalibrating(false)
      if (latency === null) {
        setCalibrationNote('Need at least three taps close to the clicks.')
        return
      }
      update({ latencyMs: latency })
      setCalibrationNote(`Saved ${latency} ms. Scores subtract this delay.`)
    })
  }

  useRhythmKeys(
    {
      toggle: () => (playing ? stop() : play()),
      faster: () => changeBpm(1),
      slower: () => changeBpm(-1),
      tapTempo,
      restart: () => play(),
      next: () => update({ tempo: { ...read().tempo, approvedStep: read().tempo.approvedStep + 1 } }),
      previous: () => update({ tempo: { ...read().tempo, approvedStep: Math.max(0, read().tempo.approvedStep - 1) } }),
      stop,
      tap: (audioTime) => {
        if (calibrating) calibrationTaps.current.push(audioTime)
      },
    },
    calibrating,
  )

  function setSignature(signature: TimeSignature) {
    if (signatureError(signature)) return
    update({ signature, accentMap: null })
    if (playing) play()
  }

  function setParts(parts: number) {
    update({ parts, accentMap: null })
    if (playing) play()
  }

  const presetId = METER_PRESETS.find((item) => sameMeter(item.signature, settings.signature))?.id ?? 'custom'
  const map = accentMapFor(settings)
  const sequencing = settings.transition.mode !== 'steady'
  const snap = useTransport()
  const sequenceNow = sequencing
    ? sequenceAtTick(
        settings.signature,
        settings.transition.steps,
        settings.transition.mode === 'continuous',
        snap.playing ? snap.tick : 0,
        settings.countInBars,
      )
    : null
  const liveParts = sequencing ? (snap.playing ? snap.parts : sequenceNow?.parts ?? settings.parts) : settings.parts
  const beatSize = beatTicks(settings.signature)

  return (
    <div className="rh-panel">
      <div className="rh-transport">
        <BpmControl bpm={settings.bpm} onChange={(bpm) => update({ bpm })} onNudge={changeBpm} onTap={tapTempo} />
        <div className="rh-actions">
          <button type="button" className="rh-btn rh-btn-primary" onClick={() => (playing ? stop() : play())}>
            {playing ? 'Stop' : 'Start'}
          </button>
          <button type="button" className="rh-btn" onClick={() => play()}>Restart</button>
        </div>
      </div>
      <p className="rh-help">BPM is the {beatUnitLabel(settings.signature)}. {meterLabel(settings.signature)} has {beatsPerBar(settings.signature)} beats in a bar.</p>

      <LiveMetronome
        parts={liveParts}
        sequenceNote={sequenceCaption(settings, sequenceNow, snap.playing, snap.countIn)}
        onCycle={sequencing ? undefined : (index) => {
          const next = map.map((state, slot) => (slot === index ? cycleAccent(state) : state))
          update({ accentMap: next })
        }}
        onContinue={() => update({ tempo: { ...read().tempo, approvedStep: read().tempo.approvedStep + 1 } })}
      />

      <div className="rh-chip-row" role="group" aria-label="Subdivision changes">
        {(['steady', 'continuous', 'fixed'] as const).map((mode) => (
          <button
            key={mode}
            type="button"
            className={settings.transition.mode === mode ? 'rh-chip is-active' : 'rh-chip'}
            onClick={() => setTransition({ ...settings.transition, mode })}
          >
            {mode === 'steady' ? 'Steady' : mode === 'continuous' ? 'Continuous' : 'Fixed sequence'}
          </button>
        ))}
      </div>
      {sequencing ? (
        <SequenceEditor
          settings={settings}
          activeIndex={snap.playing ? sequenceNow?.index ?? -1 : -1}
          onChange={setTransition}
        />
      ) : (
        <div className="rh-chip-row" role="group" aria-label="Subdivision">
          {SUBDIVISION_PARTS.map((parts) => {
            const available = slotTicks(settings.signature, parts) !== null
            return (
              <button
                key={parts}
                type="button"
                className={settings.parts === parts ? 'rh-chip is-active' : 'rh-chip'}
                disabled={!available}
                onClick={() => setParts(parts)}
              >
                {subdivisionName(parts, beatSize)}
              </button>
            )
          })}
        </div>
      )}
      {sequencing ? (
        <p className="rh-help">
          {describeSequence(settings.signature, settings.transition.steps, settings.transition.mode === 'continuous', settings.bpm)}
          {' '}Each step plays its own rhythm at its own BPM. Continuous repeats from the top. Fixed plays the list once, then holds the last step. Editing while it plays starts again from the first bar.
        </p>
      ) : null}

      <details className="rh-advanced">
        <summary>Meter and display</summary>
      <div className="rh-split">
        <label className="rh-field">
          <span>Meter</span>
          <select
            value={presetId}
            onChange={(event) => {
              const preset = METER_PRESETS.find((item) => item.id === event.target.value)
              if (preset) setSignature(preset.signature)
            }}
          >
            {METER_PRESETS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            <option value="custom">Custom</option>
          </select>
        </label>
        <label className="rh-field">
          <span>Counts</span>
          <input
            type="number"
            min={1}
            max={16}
            value={settings.signature.numerator}
            onChange={(event) => setSignature({ ...settings.signature, numerator: Number(event.target.value) })}
          />
        </label>
        <label className="rh-field">
          <span>Division</span>
          <select
            value={settings.signature.denominator}
            onChange={(event) => setSignature({ ...settings.signature, denominator: Number(event.target.value) as Denominator, beatGroup: 1 })}
          >
            {[2, 4, 8, 16].map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
        <label className="rh-field">
          <span>Beat group</span>
          <select
            value={settings.signature.beatGroup}
            onChange={(event) => setSignature({ ...settings.signature, beatGroup: Number(event.target.value) })}
          >
            {beatGroups(settings.signature).map((group) => (
              <option key={group} value={group}>{group === 1 ? 'Each written beat' : `${group} notes per beat`}</option>
            ))}
          </select>
        </label>
        <label className="rh-field">
          <span>Count-in</span>
          <select
            value={settings.countInBars}
            onChange={(event) => {
              update({ countInBars: Number(event.target.value) })
              if (playing && read().transition.mode !== 'steady') play()
            }}
          >
            {[0, 1, 2, 3, 4].map((bars) => <option key={bars} value={bars}>{bars === 0 ? 'None' : `${bars} bar${bars === 1 ? '' : 's'}`}</option>)}
          </select>
        </label>
      </div>
      <label className="rh-check">
        <input
          type="checkbox"
          checked={settings.subdivisionAudible}
          onChange={(event) => update({ subdivisionAudible: event.target.checked, accentMap: null })}
        />
        Play subdivision clicks
      </label>

      <div className="rh-chip-row" role="group" aria-label="Display">
        {(['grid', 'notation', 'both'] as const).map((display) => (
          <button key={display} type="button" className={settings.display === display ? 'rh-chip is-active' : 'rh-chip'} onClick={() => update({ display })}>
            {display === 'grid' ? 'Beat grid' : display === 'notation' ? 'Notation' : 'Combined'}
          </button>
        ))}
      </div>
      </details>

      <details className="rh-advanced">
        <summary>Sound, gaps, and tempo</summary>
        <SoundGapTempo calibrating={calibrating} calibrationNote={calibrationNote} onCalibrate={calibrate} />
      </details>
    </div>
  )
}

function LiveMetronome({
  onCycle,
  onContinue,
  parts,
  sequenceNote,
}: {
  onCycle?: (index: number) => void
  onContinue: () => void
  parts: number
  sequenceNote: string
}) {
  const { settings } = usePracticeControls()
  const snap = useTransport()
  const place = snap.playing && !snap.waiting ? placeInBar(snap.tick, settings.signature, parts) : null
  const playBar = place ? place.bar - settings.countInBars : -1
  const gap = place ? gapSilent(settings.gap, playBar, place.beat, beatsPerBar(settings.signature)) : false
  const pattern = uniformPattern(settings.signature, 1, parts)
  const showGrid = settings.display !== 'notation'
  const showStaff = settings.display !== 'grid'
  const step = nextTempoStep(settings.tempo, settings.bpm, playBar)
  return (
    <div className="rh-stage">
      <p className="rh-position">
        {snap.countIn ? 'Count-in' : snap.playing ? `Bar ${Math.max(1, playBar + 1)} · beat ${place ? place.beat + 1 : 1}` : 'Stopped'}
        {snap.playing ? ` · ${Math.round(snap.bpm)} BPM` : ''}
        {gap ? ' · silent' : ''}
        {' · '}{notesPerBar(settings.signature, parts)} notes in the bar
      </p>
      {sequenceNote ? <p className="rh-position">{sequenceNote}</p> : null}
      {step && snap.playing ? (
        <button type="button" className="rh-btn" onClick={onContinue}>
          Continue to {step} BPM
        </button>
      ) : null}
      {showGrid ? (
        <BeatGrid
          signature={settings.signature}
          parts={parts}
          states={onCycle ? accentMapFor(settings) : accentMapFor({ ...settings, parts, accentMap: null })}
          activeSlot={place?.slotInBar ?? -1}
          gap={gap}
          onCycle={onCycle}
        />
      ) : null}
      {showStaff ? (
        <div className="rh-scroll">
          <StaffNotation signature={settings.signature} notes={pattern.notes} bars={1} activeTick={snap.playing && !snap.waiting ? localTick(snap.tick, settings) : null} />
        </div>
      ) : null}
    </div>
  )
}

function localTick(tick: number, settings: { signature: TimeSignature; countInBars: number }) {
  const size = beatTicks(settings.signature) * beatsPerBar(settings.signature)
  const origin = settings.countInBars * size
  if (tick < origin) return tick % size
  return (tick - origin) % size
}

function sequenceCaption(
  settings: RhythmSettings,
  place: ReturnType<typeof sequenceAtTick> | null,
  playing: boolean,
  countIn: boolean,
): string {
  if (!place || !playing || settings.transition.mode === 'steady') return ''
  const beat = beatTicks(settings.signature)
  const name = subdivisionName(place.parts, beat)
  const tempo = place.bpm ?? settings.bpm
  if (countIn) return `Sequence starts with ${subdivisionPlural(place.parts, beat)} at ${tempo} BPM.`
  if (place.holding) return `Holding ${subdivisionPlural(place.parts, beat)} at ${tempo} BPM.`
  const stepCount = sanitizeSteps(settings.transition.steps, beat).length
  return `${name} at ${tempo} BPM · step ${place.index + 1} of ${stepCount}, bar ${place.barInStep + 1} of ${place.bars}.`
}

function SequenceEditor({
  settings,
  activeIndex,
  onChange,
}: {
  settings: RhythmSettings
  activeIndex: number
  onChange: (transition: TransitionPlan) => void
}) {
  const steps = settings.transition.steps
  const beat = beatTicks(settings.signature)

  function commit(next: SequenceStep[]) {
    onChange({ ...settings.transition, steps: next })
  }

  function addStep() {
    if (steps.length >= 16) return
    const last = steps[steps.length - 1]?.parts ?? 1
    const parts = SUBDIVISION_PARTS.find((value) => value !== last && slotTicks(settings.signature, value) !== null) ?? 1
    const bpm = steps[steps.length - 1]?.bpm ?? settings.bpm
    commit([...steps, { parts, bars: 1, bpm }])
  }

  return (
    <div className="rh-sequence">
      <ol className="rh-sequence-list">
        {steps.map((step, index) => {
          const fits = slotTicks(settings.signature, step.parts) !== null
          return (
            <li key={`${index}-${step.parts}`} className={index === activeIndex ? 'rh-sequence-step is-current' : 'rh-sequence-step'}>
              <span className="rh-sequence-index">{index + 1}</span>
              <label className="rh-field">
                <span>Rhythm</span>
                <select
                  value={step.parts}
                  onChange={(event) => {
                    const parts = Number(event.target.value)
                    commit(steps.map((item, itemIndex) => (itemIndex === index ? { ...item, parts } : item)))
                  }}
                >
                  {SUBDIVISION_PARTS.map((parts) => (
                    <option key={parts} value={parts} disabled={slotTicks(settings.signature, parts) === null && parts !== step.parts}>
                      {subdivisionName(parts, beat)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="rh-field rh-sequence-bars">
                <span>Bars</span>
                <input
                  type="number"
                  min={1}
                  max={32}
                  aria-label={`Bars for step ${index + 1}`}
                  value={step.bars}
                  onChange={(event) => {
                    const bars = Math.min(32, Math.max(1, Math.round(Number(event.target.value)) || 1))
                    commit(steps.map((item, itemIndex) => (itemIndex === index ? { ...item, bars } : item)))
                  }}
                />
              </label>
              <label className="rh-field rh-sequence-bpm">
                <span>BPM</span>
                <input
                  type="number"
                  min={20}
                  max={300}
                  aria-label={`BPM for step ${index + 1}`}
                  value={step.bpm ?? settings.bpm}
                  onChange={(event) => {
                    const bpm = clampBpm(Number(event.target.value))
                    commit(steps.map((item, itemIndex) => (itemIndex === index ? { ...item, bpm } : item)))
                  }}
                />
              </label>
              {!fits ? <span className="rh-help">This meter plays the beat for this step.</span> : null}
              <div className="rh-sequence-actions">
                <button type="button" className="rh-btn" disabled={index === 0} onClick={() => {
                  const next = [...steps]
                  const previous = next[index - 1]
                  const current = next[index]
                  if (!previous || !current) return
                  next[index - 1] = current
                  next[index] = previous
                  commit(next)
                }}>Up</button>
                <button type="button" className="rh-btn" disabled={index === steps.length - 1} onClick={() => {
                  const next = [...steps]
                  const current = next[index]
                  const following = next[index + 1]
                  if (!current || !following) return
                  next[index] = following
                  next[index + 1] = current
                  commit(next)
                }}>Down</button>
                <button type="button" className="rh-btn" disabled={steps.length === 1} onClick={() => commit(steps.filter((_, itemIndex) => itemIndex !== index))}>Remove</button>
              </div>
            </li>
          )
        })}
      </ol>
      <button type="button" className="rh-btn" onClick={addStep} disabled={steps.length >= 16}>Add step</button>
    </div>
  )
}

function sameMeter(a: TimeSignature, b: TimeSignature) {
  return a.numerator === b.numerator && a.denominator === b.denominator && a.beatGroup === b.beatGroup
}

function BpmControl({ bpm, onChange, onNudge, onTap }: { bpm: number; onChange: (bpm: number) => void; onNudge: (delta: number) => void; onTap: () => void }) {
  return (
    <div className="rh-bpm">
      <button type="button" className="rh-btn" onClick={() => onNudge(-1)} aria-label="Decrease BPM">−</button>
      <label>
        <span className="rh-sr">BPM</span>
        <input
          className="rh-bpm-input"
          type="number"
          min={20}
          max={300}
          value={bpm}
          onChange={(event) => onChange(clampBpm(Number(event.target.value)))}
        />
      </label>
      <button type="button" className="rh-btn" onClick={() => onNudge(1)} aria-label="Increase BPM">+</button>
      <input type="range" min={20} max={300} value={bpm} onChange={(event) => onChange(clampBpm(Number(event.target.value)))} aria-label="BPM slider" />
      <button type="button" className="rh-btn" onClick={onTap}>Tap</button>
    </div>
  )
}

function SoundGapTempo({ calibrating, calibrationNote, onCalibrate }: { calibrating: boolean; calibrationNote: string; onCalibrate: () => void }) {
  const { settings, update } = usePracticeControls()
  const current = bpmForBar(settings.tempo, settings.bpm, 0)
  return (
    <div className="rh-stack">
      <div className="rh-split">
        <label className="rh-field">
          <span>Click</span>
          <select value={settings.click} onChange={(event) => update({ click: event.target.value as typeof settings.click })}>
            <option value="digital">Digital click</option>
            <option value="woodblock">Woodblock</option>
            <option value="cowbell">Cowbell</option>
            <option value="mechanical">Mechanical</option>
            <option value="beep">Electronic beep</option>
          </select>
        </label>
        <Volume label="Master" value={settings.volumes.master} onChange={(master) => update({ volumes: { ...settings.volumes, master } })} />
        <Volume label="Accent" value={settings.volumes.accent} onChange={(accent) => update({ volumes: { ...settings.volumes, accent } })} />
        <Volume label="Beat" value={settings.volumes.beat} onChange={(beat) => update({ volumes: { ...settings.volumes, beat } })} />
        <Volume label="Subdivision" value={settings.volumes.subdivision} onChange={(subdivision) => update({ volumes: { ...settings.volumes, subdivision } })} />
      </div>
      <p className="rh-help">Click a grid slot to cycle accent, normal, and silent. The main beat uses a different pitch from the subdivisions. A background tab may throttle the scheduler; keep this tab open while you practice.</p>
      <div className="rh-split">
        <label className="rh-field">
          <span>Gaps</span>
          <select value={settings.gap.mode} onChange={(event) => update({ gap: { ...settings.gap, mode: event.target.value as typeof settings.gap.mode } })}>
            <option value="off">No gaps</option>
            <option value="bars">Silent bars</option>
            <option value="beats">Silent beats</option>
            <option value="random-beats">Random muted beats</option>
          </select>
        </label>
        {settings.gap.mode === 'bars' ? (
          <>
            <NumberField label="Audible bars" value={settings.gap.audibleBars} min={0} max={16} onChange={(audibleBars) => update({ gap: { ...settings.gap, audibleBars } })} />
            <NumberField label="Silent bars" value={settings.gap.silentBars} min={0} max={16} onChange={(silentBars) => update({ gap: { ...settings.gap, silentBars } })} />
          </>
        ) : null}
        {settings.gap.mode === 'beats' ? (
          <>
            <NumberField label="Audible beats" value={settings.gap.audibleBeats} min={0} max={32} onChange={(audibleBeats) => update({ gap: { ...settings.gap, audibleBeats } })} />
            <NumberField label="Silent beats" value={settings.gap.silentBeats} min={0} max={32} onChange={(silentBeats) => update({ gap: { ...settings.gap, silentBeats } })} />
          </>
        ) : null}
        {settings.gap.mode === 'random-beats' ? (
          <NumberField label="Mute chance %" value={Math.round(settings.gap.muteChance * 100)} min={0} max={100} onChange={(value) => update({ gap: { ...settings.gap, muteChance: value / 100 } })} />
        ) : null}
      </div>
      <div className="rh-chip-row" role="group" aria-label="Tempo plan">
        {(['steady', 'ladder', 'bars'] as const).map((kind) => (
          <button
            key={kind}
            type="button"
            className={settings.tempo.kind === kind ? 'rh-chip is-active' : 'rh-chip'}
            onClick={() => update({ tempo: { ...settings.tempo, kind, enabled: kind === 'ladder', approvedStep: 0 } })}
          >
            {kind === 'steady' ? 'One tempo' : kind === 'ladder' ? 'Ladder' : 'Bar tempos'}
          </button>
        ))}
      </div>
      {settings.tempo.kind === 'ladder' ? (
        <div className="rh-split">
          <NumberField label="Target" value={settings.tempo.targetBpm} min={20} max={300} onChange={(targetBpm) => update({ tempo: { ...settings.tempo, targetBpm } })} />
          <NumberField label="Step" value={settings.tempo.increment} min={-40} max={40} onChange={(increment) => update({ tempo: { ...settings.tempo, increment: increment || 5 } })} />
          <NumberField label="Bars before increase" value={settings.tempo.barsPerStep} min={1} max={64} onChange={(barsPerStep) => update({ tempo: { ...settings.tempo, barsPerStep } })} />
          <label className="rh-check"><input type="checkbox" checked={settings.tempo.manual} onChange={(event) => update({ tempo: { ...settings.tempo, manual: event.target.checked } })} /> Confirm each tempo</label>
          <label className="rh-check"><input type="checkbox" checked={settings.tempo.repeat} onChange={(event) => update({ tempo: { ...settings.tempo, repeat: event.target.checked } })} /> Hold this tempo</label>
          <p className="rh-help">Climbs from {settings.bpm} toward {settings.tempo.targetBpm}. First step is {current} BPM. Changes land on a beat.</p>
        </div>
      ) : null}
      {settings.tempo.kind === 'bars' ? <TempoMapEditor /> : null}
      <div className="rh-split">
        <NumberField label="Latency ms" value={settings.latencyMs} min={-200} max={200} onChange={(latencyMs) => update({ latencyMs })} />
        <button type="button" className="rh-btn" onClick={onCalibrate} disabled={calibrating}>{calibrating ? 'Listening…' : 'Calibrate'}</button>
      </div>
      <p className="rh-help">{calibrationNote || 'Accuracy scores are estimates. Hardware and the browser add a delay, so calibrate if every tap looks early or late by the same amount.'}</p>
    </div>
  )
}

function TempoMapEditor() {
  const { settings, update } = usePracticeControls()
  const snap = useTransport()
  const spans = settings.tempo.spans
  const playBar = snap.bar - settings.countInBars
  const place = tempoAtBar(spans, settings.tempo.loop, snap.playing ? playBar : -1, settings.bpm)
  const activeIndex = snap.playing ? place.index : -1

  function commit(next: TempoSpan[]) {
    update({ tempo: { ...settings.tempo, spans: next } })
  }

  function addSpan() {
    if (spans.length >= 24) return
    const last = spans[spans.length - 1]
    commit([...spans, { bars: last?.bars ?? 4, bpm: clampBpm((last?.bpm ?? settings.bpm) + 10) }])
  }

  let cursor = 1
  return (
    <div className="rh-sequence">
      <ol className="rh-sequence-list">
        {spans.map((span, index) => {
          const start = cursor
          const end = cursor + span.bars - 1
          cursor += span.bars
          const range = start === end ? `Bar ${start}` : `Bars ${start}–${end}`
          return (
            <li key={index} className={index === activeIndex ? 'rh-sequence-step is-current' : 'rh-sequence-step'}>
              <span className="rh-sequence-index rh-sequence-range">{range}</span>
              <label className="rh-field rh-sequence-bars">
                <span className="rh-sr">Bars at this tempo</span>
                <input
                  type="number"
                  min={1}
                  max={64}
                  value={span.bars}
                  onChange={(event) => {
                    const bars = Math.min(64, Math.max(1, Math.round(Number(event.target.value)) || 1))
                    commit(spans.map((item, itemIndex) => (itemIndex === index ? { ...item, bars } : item)))
                  }}
                />
              </label>
              <span>bars at</span>
              <label className="rh-field rh-sequence-bars">
                <span className="rh-sr">BPM for {range}</span>
                <input
                  type="number"
                  min={20}
                  max={300}
                  value={span.bpm}
                  onChange={(event) => {
                    const bpm = clampBpm(Number(event.target.value))
                    commit(spans.map((item, itemIndex) => (itemIndex === index ? { ...item, bpm } : item)))
                  }}
                />
              </label>
              <span>BPM</span>
              <div className="rh-sequence-actions">
                <button type="button" className="rh-btn" disabled={index === 0} onClick={() => {
                  const next = [...spans]
                  const previous = next[index - 1]
                  const current = next[index]
                  if (!previous || !current) return
                  next[index - 1] = current
                  next[index] = previous
                  commit(next)
                }}>Up</button>
                <button type="button" className="rh-btn" disabled={index === spans.length - 1} onClick={() => {
                  const next = [...spans]
                  const current = next[index]
                  const following = next[index + 1]
                  if (!current || !following) return
                  next[index] = following
                  next[index + 1] = current
                  commit(next)
                }}>Down</button>
                <button type="button" className="rh-btn" disabled={spans.length === 1} onClick={() => commit(spans.filter((_, itemIndex) => itemIndex !== index))}>Remove</button>
              </div>
            </li>
          )
        })}
      </ol>
      <button type="button" className="rh-btn" onClick={addSpan} disabled={spans.length >= 24}>Add tempo</button>
      <label className="rh-check">
        <input
          type="checkbox"
          checked={settings.tempo.loop}
          onChange={(event) => update({ tempo: { ...settings.tempo, loop: event.target.checked } })}
        />
        Repeat the progression
      </label>
      <p className="rh-help">
        {describeTempoMap(spans, settings.tempo.loop, settings.bpm)}
        {' '}
        {snap.playing && place.holding ? `Holding ${place.bpm} BPM.` : snap.playing ? `Now ${place.bpm} BPM.` : 'The next tempo starts on the downbeat.'}
        {' '}Count-in uses the first tempo.
      </p>
    </div>
  )
}

function Volume({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className="rh-field">
      <span>{label}</span>
      <input type="range" min={0} max={1} step={0.01} value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  )
}

function NumberField({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
  return (
    <label className="rh-field">
      <span>{label}</span>
      <input type="number" min={min} max={max} value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  )
}
