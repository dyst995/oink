export function FunkLayer({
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
