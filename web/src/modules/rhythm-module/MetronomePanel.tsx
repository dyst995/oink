import { useEffect, useState, useRef } from 'react'
import { useLaunchConfig } from '../../practice/useLaunchConfig.ts'
import { useTransport } from './MetronomeContext.tsx'
import { usePracticeControls } from './usePracticeControls.ts'
import { useRhythmKeys } from './useRhythmKeys.ts'
import { getMetronomeEngine } from './audio/engine.ts'
import {
  beatTicks,
  beatsPerBar,
  clampBpm,
  signatureError,
  slotTicks,
  SUBDIVISION_PARTS,
  subdivisionName,
  type TimeSignature,
} from './theory/duration.ts'
import { accentMapFor, buildMetronomeSpec, type RhythmSettings, type TransitionPlan } from './theory/spec.ts'
import {
  createSequenceClock,
  describeSequence,
  sanitizeSteps,
  sequenceAtTick,
  subdivisionPlural,
} from './theory/subdivision.ts'
import { cycleAccent } from './theory/grid.ts'
import { estimateLatency } from './theory/accuracy.ts'
import { BpmControl } from './MetronomeBpm.tsx'
import { LiveMetronome } from './MetronomeLive.tsx'
import { SequenceEditor } from './MetronomeSequence.tsx'
import { MetronomeMeter } from './MetronomeMeter.tsx'
import { SoundGapTempo } from './MetronomeSound.tsx'

export function MetronomePanel() {
  const launch = useLaunchConfig()
  const practice = usePracticeControls()
  const { settings, update, read, playing, start, stop, tapTempo, changeBpm } = practice

  useEffect(() => {
    if (!launch.bpm) return
    update({ bpm: clampBpm(Number(launch.bpm)) })
  }, [launch.bpm])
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
        <div className="rh-actions">
          <button type="button" className="rh-btn rh-btn-primary ui-btn ui-btn-primary" onClick={() => (playing ? stop() : play())}>
            {playing ? 'Stop' : 'Start'}
          </button>
          <button type="button" className="rh-btn ui-btn" onClick={() => play()}>Restart</button>
        </div>
        <BpmControl bpm={settings.bpm} onChange={(bpm) => update({ bpm })} onNudge={changeBpm} onTap={tapTempo} />
      </div>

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

      <MetronomeMeter
        signature={settings.signature}
        countInBars={settings.countInBars}
        subdivisionAudible={settings.subdivisionAudible}
        display={settings.display}
        onSignature={setSignature}
        onCountIn={(countInBars) => {
          update({ countInBars })
          if (playing && read().transition.mode !== 'steady') play()
        }}
        onSubdivisionAudible={(subdivisionAudible) => update({ subdivisionAudible, accentMap: null })}
        onDisplay={(display) => update({ display })}
      />

      <details className="rh-advanced">
        <summary>Sound, gaps, and tempo</summary>
        <SoundGapTempo calibrating={calibrating} calibrationNote={calibrationNote} onCalibrate={calibrate} />
      </details>
    </div>
  )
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
