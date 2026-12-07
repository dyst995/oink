import { useEffect, useRef, useState } from 'react'
import { readSignal, type PitchReading } from '../audio/detect.ts'
import { centsBetween, classifyCents, describeFrequency, openFrequency } from '../theory/pitch.ts'
import type { EarSettings } from '../storage.ts'
import { trialStamp, type Trial } from '../theory/stats.ts'
import { playFrequencies } from './shared.tsx'

export function MicPanel({ settings, onTrial }: { settings: EarSettings; onTrial: (trial: Trial) => void }) {
  const [blind, setBlind] = useState(false)
  const [stringNumber, setStringNumber] = useState(6)
  const [oneReference, setOneReference] = useState(false)
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([])
  const [deviceId, setDeviceId] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [live, setLive] = useState<PitchReading | null>(null)
  const [reveal, setReveal] = useState<{ cents: number; name: string; frequency: number } | null>(null)
  const [notice, setNotice] = useState('')
  const recent = useRef<number[]>([])
  const stream = useRef<MediaStream | null>(null)
  const audio = useRef<AudioContext | null>(null)
  const timer = useRef<number | null>(null)

  function stop() {
    if (timer.current != null) window.clearInterval(timer.current)
    timer.current = null
    stream.current?.getTracks().forEach((track) => track.stop())
    stream.current = null
    void audio.current?.close()
    audio.current = null
    recent.current = []
    setLive(null)
  }

  useEffect(() => stop, [])

  async function start(nextDevice = deviceId) {
    stop()
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('This browser cannot open a microphone. Audio stays on this device either way.')
      return
    }
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        audio: {
          deviceId: nextDevice ? { exact: nextDevice } : undefined,
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      })
      stream.current = media
      const context = new AudioContext()
      audio.current = context
      const source = context.createMediaStreamSource(media)
      const analyser = context.createAnalyser()
      analyser.fftSize = 4096
      source.connect(analyser)
      const listed = await navigator.mediaDevices.enumerateDevices()
      setDevices(listed.filter((item) => item.kind === 'audioinput'))
      const buffer = new Float32Array(analyser.fftSize)
      timer.current = window.setInterval(() => {
        analyser.getFloatTimeDomainData(buffer)
        const next = readSignal(buffer, context.sampleRate, recent.current)
        if (next.frequency && next.confidence >= 0.8) recent.current = [...recent.current, next.frequency].slice(-5)
        setLive(next)
      }, 50)
      setError(null)
    } catch {
      setError('Microphone access was blocked. Allow it for this page, or pick another input. The audio is analyzed locally and is not recorded or uploaded.')
    }
  }

  const target = openFrequency(stringNumber, settings.a4)
  const cents = live?.frequency ? centsBetween(live.frequency, target) : null
  const shown = !blind && live?.stable && cents != null

  function submit() {
    if (!live?.stable || !live.frequency) {
      setNotice('Play one steady note. This signal was too quiet or unstable, so it was not counted.')
      setReveal(null)
      return
    }
    const errorCents = centsBetween(live.frequency, target)
    const described = describeFrequency(live.frequency, settings.a4)
    setReveal({ cents: errorCents, name: described.name, frequency: live.frequency })
    setNotice('')
    onTrial({
      at: trialStamp(),
      skill: 'microphone',
      correct: Math.abs(errorCents) <= settings.tolerance,
      cents: Math.abs(errorCents),
      string: stringNumber,
      direction: classifyCents(errorCents, settings.tolerance),
      finalError: Math.abs(errorCents),
    })
  }

  return (
    <article className="ear-card">
      <h2>Tune the real guitar</h2>
      <p>
        The microphone listens for one note at a time. It does not identify chords. Use it to check a string after you have tuned by ear.
        The signal stays in the browser.
      </p>
      <div className="ear-row">
        <button type="button" className="ear-play" onClick={() => void start()}>{live ? 'Restart input' : 'Use microphone'}</button>
        <button type="button" onClick={stop}>Stop</button>
        <button type="button" className={blind ? 'is-active' : ''} onClick={() => { setBlind((value) => !value); setReveal(null) }}>{blind ? 'Blind practice' : 'Assisted'}</button>
      </div>
      {devices.length ? (
        <label>
          Input
          <select value={deviceId} onChange={(event) => { setDeviceId(event.target.value); void start(event.target.value) }}>
            <option value="">Default</option>
            {devices.map((device) => <option key={device.deviceId} value={device.deviceId}>{device.label || 'Audio input'}</option>)}
          </select>
        </label>
      ) : null}
      {error ? <p className="ear-feedback">{error}</p> : null}
      <div className="ear-meter" aria-hidden="true"><span style={{ width: `${Math.min(100, (live?.rms ?? 0) * 500)}%` }} /></div>
      <p>{live?.stable ? 'Signal is steady.' : live ? 'Waiting for a steady note.' : 'Input is off.'}</p>
      <label className="ear-check">
        <input type="checkbox" checked={oneReference} onChange={(event) => setOneReference(event.target.checked)} />
        Hear only the low E reference, then check every string
      </label>
      <div className="ear-row">
        {[6, 5, 4, 3, 2, 1].map((string) => (
          <button key={string} type="button" className={string === stringNumber ? 'is-active' : ''} onClick={() => { setStringNumber(string); setReveal(null) }}>
            String {string}
          </button>
        ))}
      </div>
      <button type="button" onClick={() => playFrequencies([oneReference ? openFrequency(6, settings.a4) : target], settings)}>
        {oneReference ? 'Hear low E' : 'Hear this string'}
      </button>
      {shown && cents != null ? (
        <div className="ear-readout">
          <p>Heard {describeFrequency(live?.frequency ?? target, settings.a4).name} at {(live?.frequency ?? 0).toFixed(2)} Hz.</p>
          <p>Target {describeFrequency(target, settings.a4).name} at {target.toFixed(2)} Hz.</p>
          <p>{Math.abs(cents).toFixed(1)} cents {classifyCents(cents, settings.tolerance)}.</p>
          <div className="ear-needle-track" aria-hidden="true"><span style={{ left: `${50 + Math.max(-50, Math.min(50, cents))}%` }} /></div>
        </div>
      ) : null}
      <button type="button" onClick={submit}>Submit this string</button>
      {notice ? <p>{notice}</p> : null}
      {reveal ? (
        <div className="ear-feedback">
          <p>String {stringNumber} measured {reveal.name} at {reveal.frequency.toFixed(2)} Hz.</p>
          <p>{Math.abs(reveal.cents).toFixed(1)} cents {classifyCents(reveal.cents, settings.tolerance)}. Target was {target.toFixed(2)} Hz.</p>
        </div>
      ) : null}
    </article>
  )
}
