import { clampBpm } from './theory/duration.ts'

export function BpmControl({
  bpm,
  onChange,
  onNudge,
  onTap,
}: {
  bpm: number
  onChange: (bpm: number) => void
  onNudge: (delta: number) => void
  onTap: () => void
}) {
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
