import { useTransport } from './MetronomeContext.tsx'
import { usePracticeControls } from './usePracticeControls.ts'
import { clampBpm } from './theory/duration.ts'
import { bpmForBar, describeTempoMap, tempoAtBar, type TempoSpan } from './theory/tempo.ts'
import { NumberField, Volume } from './MetronomeFields.tsx'

export function SoundGapTempo({
  calibrating,
  calibrationNote,
  onCalibrate,
}: {
  calibrating: boolean
  calibrationNote: string
  onCalibrate: () => void
}) {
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

  return (
    <div className="rh-sequence">
      <ol className="rh-sequence-list">
        {spans.map((span, index) => {
          const start = spans.slice(0, index).reduce((sum, item) => sum + item.bars, 1)
          const end = start + span.bars - 1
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
