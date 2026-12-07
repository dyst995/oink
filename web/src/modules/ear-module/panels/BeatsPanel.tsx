import { useEffect, useMemo, useRef, useState } from 'react'
import { beatFrequency, createRandom, makeBeatComparison, makeBeatPresence } from '../theory/exercises.ts'
import { centsBetween } from '../theory/pitch.ts'
import type { EarSettings } from '../storage.ts'
import type { Trial } from '../theory/stats.ts'
import { playFrequencies } from './shared.tsx'

export function BeatsPanel({ settings, onTrial }: { settings: EarSettings; onTrial: (trial: Trial) => void }) {
  const [mode, setMode] = useState<'demo' | 'detect' | 'speed' | 'eliminate'>('demo')
  return (
    <article className="ear-card">
      <h2>Acoustic beats</h2>
      <p>
        Two close pitches pulse. For pure tones the pulse rate is the difference of their frequencies in hertz.
        A faster pulse does not tell you which note is sharp. The same speed happens on both sides of the match.
      </p>
      <div className="ear-row" role="tablist" aria-label="Beat exercises">
        {(['demo', 'detect', 'speed', 'eliminate'] as const).map((item) => (
          <button key={item} type="button" role="tab" aria-selected={mode === item} className={mode === item ? 'is-active' : ''} onClick={() => setMode(item)}>
            {item === 'demo' ? 'Demonstration' : item === 'detect' ? 'Are there beats?' : item === 'speed' ? 'Which is faster?' : 'Slow the beats'}
          </button>
        ))}
      </div>
      {mode === 'demo' ? <BeatDemo settings={settings} /> : null}
      {mode === 'detect' ? <BeatDetect settings={settings} onTrial={onTrial} /> : null}
      {mode === 'speed' ? <BeatSpeed settings={settings} onTrial={onTrial} /> : null}
      {mode === 'eliminate' ? <BeatEliminate settings={settings} onTrial={onTrial} /> : null}
    </article>
  )
}

function BeatDemo({ settings }: { settings: EarSettings }) {
  const [delta, setDelta] = useState(4)
  const low = 220
  const high = 220 + delta
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const node = canvas.current
    if (!node) return
    const context = node.getContext('2d')
    if (!context) return
    let frame = 0
    let raf = 0
    const draw = () => {
      frame += 1
      const { width, height } = node
      context.clearRect(0, 0, width, height)
      context.beginPath()
      context.strokeStyle = getComputedStyle(node).color || '#0f766e'
      for (let x = 0; x < width; x += 1) {
        const time = (frame / 60) + x / width * 0.05
        const sample = Math.sin(2 * Math.PI * low * time) + Math.sin(2 * Math.PI * high * time)
        const y = height / 2 - sample * height * 0.22
        if (x === 0) context.moveTo(x, y)
        else context.lineTo(x, y)
      }
      context.stroke()
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [low, high])
  return (
    <div className="ear-stack">
      <canvas ref={canvas} className="ear-wave" width={640} height={120} aria-hidden="true" />
      <label>
        Frequency difference
        <input type="range" min={0} max={20} step={0.1} value={delta} onChange={(event) => setDelta(Number(event.target.value))} />
      </label>
      <p>{low.toFixed(2)} Hz and {high.toFixed(2)} Hz · {centsBetween(high, low).toFixed(1)} cents · {beatFrequency(low, high).toFixed(2)} beats per second</p>
      <button type="button" className="ear-play" onClick={() => playFrequencies([low, high], settings, true)}>Play both</button>
    </div>
  )
}

function BeatDetect({ settings, onTrial }: { settings: EarSettings; onTrial: (trial: Trial) => void }) {
  const [seed, setSeed] = useState(3)
  const [picked, setPicked] = useState<string | null>(null)
  const question = useMemo(() => makeBeatPresence(createRandom(seed), 196), [seed])
  function answer(choice: string) {
    if (picked) return
    const ok = (choice === 'yes') === question.present
    setPicked(choice)
    onTrial({ at: new Date().toISOString(), skill: 'beats', correct: ok, cents: Math.abs(centsBetween(question.second, question.first)), direction: question.present ? 'different' : 'same' })
  }
  return (
    <div className="ear-stack">
      <p>Do you hear a pulse between these two notes?</p>
      <button type="button" onClick={() => playFrequencies([question.first, question.second], settings, true)}>Play</button>
      <div className="ear-row">
        <button type="button" onClick={() => answer('yes')} disabled={picked != null}>Beats</button>
        <button type="button" onClick={() => answer('no')} disabled={picked != null}>No beats</button>
        {picked ? <button type="button" onClick={() => { setPicked(null); setSeed((value) => value + 1) }}>Next</button> : null}
      </div>
      {picked ? <p className="ear-feedback">{(picked === 'yes') === question.present ? 'Correct.' : 'Not this time.'} The beat rate was {question.beats.toFixed(2)} Hz.</p> : null}
    </div>
  )
}

function BeatSpeed({ settings, onTrial }: { settings: EarSettings; onTrial: (trial: Trial) => void }) {
  const [seed, setSeed] = useState(9)
  const [picked, setPicked] = useState<string | null>(null)
  const question = useMemo(() => makeBeatComparison(createRandom(seed), 146.83), [seed])
  const first = question.fasterFirst ? question.faster : question.slower
  const second = question.fasterFirst ? question.slower : question.faster
  function answer(choice: 'first' | 'second') {
    if (picked) return
    const pickedFaster = choice === 'first' ? question.fasterFirst : !question.fasterFirst
    setPicked(choice)
    onTrial({ at: new Date().toISOString(), skill: 'beats', correct: pickedFaster, cents: Math.abs(first.beats - second.beats) })
  }
  return (
    <div className="ear-stack">
      <p>Which pair pulses faster?</p>
      <div className="ear-row">
        <button type="button" onClick={() => playFrequencies([first.low, first.high], settings, true)}>Play pair A</button>
        <button type="button" onClick={() => playFrequencies([second.low, second.high], settings, true)}>Play pair B</button>
      </div>
      <div className="ear-row">
        <button type="button" onClick={() => answer('first')} disabled={picked != null}>A is faster</button>
        <button type="button" onClick={() => answer('second')} disabled={picked != null}>B is faster</button>
        {picked ? <button type="button" onClick={() => { setPicked(null); setSeed((value) => value + 1) }}>Next</button> : null}
      </div>
      {picked ? <p className="ear-feedback">{(picked === 'first') === question.fasterFirst ? 'Correct.' : 'The other pair was faster.'} {question.slower.beats.toFixed(1)} Hz versus {question.faster.beats.toFixed(1)} Hz.</p> : null}
    </div>
  )
}

function BeatEliminate({ settings, onTrial }: { settings: EarSettings; onTrial: (trial: Trial) => void }) {
  const [seed, setSeed] = useState(12)
  const [offset, setOffset] = useState(0)
  const [done, setDone] = useState(false)
  const initial = useMemo(() => (createRandom(seed)() < 0.5 ? -1 : 1) * (8 + createRandom(seed + 1)() * 20), [seed])
  const reference = 110
  const target = reference * 2 ** ((initial + offset) / 1200)
  function submit() {
    if (done) return
    setDone(true)
    const final = Math.abs(initial + offset)
    onTrial({
      at: new Date().toISOString(),
      skill: 'beats',
      correct: final <= settings.tolerance,
      cents: Math.abs(initial),
      initialError: Math.abs(initial),
      finalError: final,
    })
  }
  return (
    <div className="ear-stack">
      <p>A reference stays fixed. Move the other pitch until the pulsing is as slow as you can get it. The pulse will not tell you which direction is correct, so try both.</p>
      <div className="ear-row">
        <button type="button" onClick={() => playFrequencies([reference], settings)}>Reference</button>
        <button type="button" onClick={() => playFrequencies([target], settings)}>Target</button>
        <button type="button" onClick={() => playFrequencies([reference, target], settings, true)}>Both</button>
      </div>
      <Pegs offset={offset} blind={!done} onChange={setOffset} />
      <button type="button" onClick={submit} disabled={done}>Submit</button>
      {done ? <p className="ear-feedback">You started {Math.abs(initial).toFixed(1)} cents off and finished {Math.abs(initial + offset).toFixed(1)} cents off. {Math.abs(initial + offset) <= settings.tolerance ? 'Inside the tolerance.' : 'Still outside the tolerance.'}</p> : null}
      {done ? <button type="button" onClick={() => { setDone(false); setOffset(0); setSeed((value) => value + 1) }}>Next</button> : null}
    </div>
  )
}

export function Pegs({ offset, blind, onChange }: { offset: number; blind: boolean; onChange: (value: number) => void }) {
  function nudge(delta: number) {
    onChange(Math.max(-150, Math.min(150, offset + delta)))
  }
  return (
    <div className="ear-pegs" role="group" aria-label="Pitch adjustment">
      <button type="button" onClick={() => nudge(10)} aria-label="Raise the pitch a coarse step">Tighten</button>
      <button type="button" onClick={() => nudge(1)} aria-label="Raise the pitch a fine step">Fine tighten</button>
      <button type="button" onClick={() => nudge(-1)} aria-label="Lower the pitch a fine step">Fine loosen</button>
      <button type="button" onClick={() => nudge(-10)} aria-label="Lower the pitch a coarse step">Loosen</button>
      {blind ? <p>The cent error stays hidden until you submit.</p> : <p>{offset === 0 ? 'No adjustment yet.' : `${offset > 0 ? 'Raised' : 'Lowered'} ${Math.abs(offset)} cents from the start.`}</p>}
    </div>
  )
}
