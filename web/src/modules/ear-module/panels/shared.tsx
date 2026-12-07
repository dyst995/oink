import { getToneBench, toneEvents, type Timbre } from '../audio/tones.ts'
import { LEVELS, type LevelId } from '../theory/pitch.ts'
import type { EarSettings } from '../storage.ts'

export function playFrequencies(frequencies: number[], settings: EarSettings, together = false, timbres?: Timbre[]) {
  const bench = getToneBench()
  bench.setVolume(settings.volume)
  void bench.resume()
  bench.play(toneEvents(frequencies, settings.timbre, settings.duration, settings.gap, together, timbres))
}

export function stopTones() {
  getToneBench().stop()
}

export function OptionsBar({ settings, onChange }: { settings: EarSettings; onChange: (patch: Partial<EarSettings>) => void }) {
  return (
    <div className="ear-options">
      <label>
        Level
        <select value={settings.custom ? 'custom' : settings.level} onChange={(event) => {
          if (event.target.value === 'custom') onChange({ custom: true })
          else onChange({ custom: false, level: event.target.value as LevelId })
        }}>
          {LEVELS.map((level) => (
            <option key={level.id} value={level.id}>{level.label} · {level.min}–{level.max}¢</option>
          ))}
          <option value="custom">Custom range</option>
        </select>
      </label>
      {settings.custom ? (
        <>
          <label>Min cents<input type="number" min={0} max={200} value={settings.customMin} onChange={(event) => onChange({ customMin: Number(event.target.value) })} /></label>
          <label>Max cents<input type="number" min={1} max={200} value={settings.customMax} onChange={(event) => onChange({ customMax: Number(event.target.value) })} /></label>
        </>
      ) : null}
      <label>Questions<input type="number" min={0} max={50} value={settings.questions} onChange={(event) => onChange({ questions: Number(event.target.value) })} /></label>
      <label>A4<input type="number" min={415} max={466} step={1} value={settings.a4} onChange={(event) => onChange({ a4: Number(event.target.value) })} /></label>
      <label>Tone
        <select value={settings.timbre} onChange={(event) => onChange({ timbre: event.target.value as Timbre })}>
          <option value="sine">Sine</option>
          <option value="triangle">Triangle</option>
          <option value="guitar">Guitar-like</option>
        </select>
      </label>
      <label>Length<input type="number" min={0.3} max={3} step={0.05} value={settings.duration} onChange={(event) => onChange({ duration: Number(event.target.value) })} /></label>
      <label>Gap<input type="number" min={0} max={3} step={0.05} value={settings.gap} onChange={(event) => onChange({ gap: Number(event.target.value) })} /></label>
      <label>Tolerance<input type="number" min={0} max={50} value={settings.tolerance} onChange={(event) => onChange({ tolerance: Number(event.target.value) })} /></label>
      <label className="ear-check"><input type="checkbox" checked={settings.adaptive} onChange={(event) => onChange({ adaptive: event.target.checked })} /> Adaptive</label>
      <label className="ear-check"><input type="checkbox" checked={settings.replay} onChange={(event) => onChange({ replay: event.target.checked })} /> Replay</label>
      <label className="ear-check"><input type="checkbox" checked={settings.varyTimbre} onChange={(event) => onChange({ varyTimbre: event.target.checked })} /> Different timbres</label>
      <label className="ear-check"><input type="checkbox" checked={settings.range === 'wide'} onChange={(event) => onChange({ range: event.target.checked ? 'wide' : 'guitar' })} /> Wider range</label>
      <label className="ear-check"><input type="checkbox" checked={settings.simultaneous} onChange={(event) => onChange({ simultaneous: event.target.checked })} /> Play together</label>
      <label>
        Feedback
        <select value={settings.feedback} onChange={(event) => onChange({ feedback: event.target.value as EarSettings['feedback'] })}>
          <option value="immediate">Show the cents</option>
          <option value="end">Right or wrong only</option>
        </select>
      </label>
      <div className="ear-row" role="group" aria-label="Guitar strings">
        {[6, 5, 4, 3, 2, 1].map((string) => (
          <label key={string} className="ear-check">
            <input
              type="checkbox"
              checked={settings.strings.includes(string)}
              onChange={() => {
                const next = settings.strings.includes(string)
                  ? settings.strings.filter((item) => item !== string)
                  : [...settings.strings, string]
                onChange({ strings: next.length ? next : [string] })
              }}
            />
            String {string}
          </label>
        ))}
      </div>
      <label>Volume<input type="range" min={0} max={1} step={0.01} value={settings.volume} onChange={(event) => onChange({ volume: Number(event.target.value) })} /></label>
    </div>
  )
}
