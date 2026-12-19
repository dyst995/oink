import {
  beatGroups,
  METER_PRESETS,
  type Denominator,
  type TimeSignature,
} from './theory/duration.ts'

function sameMeter(a: TimeSignature, b: TimeSignature) {
  return a.numerator === b.numerator && a.denominator === b.denominator && a.beatGroup === b.beatGroup
}

export function MetronomeMeter({
  signature,
  countInBars,
  subdivisionAudible,
  display,
  onSignature,
  onCountIn,
  onSubdivisionAudible,
  onDisplay,
}: {
  signature: TimeSignature
  countInBars: number
  subdivisionAudible: boolean
  display: 'grid' | 'notation' | 'both'
  onSignature: (signature: TimeSignature) => void
  onCountIn: (bars: number) => void
  onSubdivisionAudible: (value: boolean) => void
  onDisplay: (display: 'grid' | 'notation' | 'both') => void
}) {
  const presetId = METER_PRESETS.find((item) => sameMeter(item.signature, signature))?.id ?? 'custom'

  return (
    <details className="rh-advanced">
      <summary>Meter and display</summary>
      <div className="rh-split">
        <label className="rh-field">
          <span>Meter</span>
          <select
            value={presetId}
            onChange={(event) => {
              const preset = METER_PRESETS.find((item) => item.id === event.target.value)
              if (preset) onSignature(preset.signature)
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
            value={signature.numerator}
            onChange={(event) => onSignature({ ...signature, numerator: Number(event.target.value) })}
          />
        </label>
        <label className="rh-field">
          <span>Division</span>
          <select
            value={signature.denominator}
            onChange={(event) => onSignature({ ...signature, denominator: Number(event.target.value) as Denominator, beatGroup: 1 })}
          >
            {[2, 4, 8, 16].map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
        <label className="rh-field">
          <span>Beat group</span>
          <select
            value={signature.beatGroup}
            onChange={(event) => onSignature({ ...signature, beatGroup: Number(event.target.value) })}
          >
            {beatGroups(signature).map((group) => (
              <option key={group} value={group}>{group === 1 ? 'Each written beat' : `${group} notes per beat`}</option>
            ))}
          </select>
        </label>
        <label className="rh-field">
          <span>Count-in</span>
          <select
            value={countInBars}
            onChange={(event) => onCountIn(Number(event.target.value))}
          >
            {[0, 1, 2, 3, 4].map((bars) => <option key={bars} value={bars}>{bars === 0 ? 'None' : `${bars} bar${bars === 1 ? '' : 's'}`}</option>)}
          </select>
        </label>
      </div>
      <label className="rh-check">
        <input
          type="checkbox"
          checked={subdivisionAudible}
          onChange={(event) => onSubdivisionAudible(event.target.checked)}
        />
        Play subdivision clicks
      </label>

      <div className="rh-chip-row" role="group" aria-label="Display">
        {(['grid', 'notation', 'both'] as const).map((item) => (
          <button key={item} type="button" className={display === item ? 'rh-chip is-active' : 'rh-chip'} onClick={() => onDisplay(item)}>
            {item === 'grid' ? 'Beat grid' : item === 'notation' ? 'Notation' : 'Combined'}
          </button>
        ))}
      </div>
    </details>
  )
}
