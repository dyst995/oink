import { DEFAULT_GENERATE, type GenerateOptions } from './theory/generate.ts'
import { clampLevel } from './funkHelpers.ts'

export function GeneratorForm({
  options,
  onChange,
  onGenerate,
}: {
  options: GenerateOptions
  onChange: (options: GenerateOptions) => void
  onGenerate: (options: GenerateOptions) => void
}) {
  function set<K extends keyof GenerateOptions>(key: K, value: GenerateOptions[K]) {
    onChange({ ...options, [key]: value })
  }
  return (
    <div className="fk-stack">
      <div className="fk-recipe">
        <label>Bars<input type="number" min={1} max={8} value={options.bars} onChange={(event) => set('bars', Number(event.target.value))} /></label>
        <label>
          Subdivision
          <select value={options.subdivision} onChange={(event) => set('subdivision', event.target.value === 'eighth' ? 'eighth' : 'sixteenth')}>
            <option value="eighth">Eighth notes</option>
            <option value="sixteenth">Sixteenth notes</option>
          </select>
        </label>
        <label>Difficulty<input type="number" min={1} max={5} value={options.difficulty} onChange={(event) => set('difficulty', clampLevel(Number(event.target.value)))} /></label>
        <label>Sounded<input type="range" min={0} max={1} step={0.05} value={options.chordDensity} onChange={(event) => set('chordDensity', Number(event.target.value))} /></label>
        <label>Muted<input type="range" min={0} max={1} step={0.05} value={options.muteDensity} onChange={(event) => set('muteDensity', Number(event.target.value))} /></label>
        <label>Rests<input type="range" min={0} max={1} step={0.05} value={options.restDensity} onChange={(event) => set('restDensity', Number(event.target.value))} /></label>
        <label>Accents<input type="range" min={0} max={1} step={0.05} value={options.accentDensity} onChange={(event) => set('accentDensity', Number(event.target.value))} /></label>
        <label>Syncopation<input type="range" min={0} max={1} step={0.05} value={options.syncopation} onChange={(event) => set('syncopation', Number(event.target.value))} /></label>
        <label>Repetition<input type="range" min={0} max={1} step={0.05} value={options.repetition} onChange={(event) => set('repetition', Number(event.target.value))} /></label>
        <label>Complexity<input type="range" min={0} max={1} step={0.05} value={options.complexity} onChange={(event) => set('complexity', Number(event.target.value))} /></label>
      </div>
      <div className="fk-tool-row">
        {(['chord', 'mute', 'rest', 'sustain'] as const).map((kind) => (
          <label key={kind} className="fk-check">
            <input
              type="checkbox"
              checked={options.allow[kind]}
              onChange={(event) => set('allow', { ...options.allow, [kind]: event.target.checked })}
            />
            {kind}
          </label>
        ))}
      </div>
      <div className="fk-tool-row">
        <button type="button" onClick={() => onGenerate(options)}>Generate</button>
        <button type="button" onClick={() => onGenerate({ ...options, seed: (options.seed + 1) % 1000000 })}>Shuffle</button>
        <button type="button" onClick={() => onChange(DEFAULT_GENERATE)}>Reset generator</button>
      </div>
      <p className="fk-help">Beginner difficulty repeats one cell across the bar. Higher difficulty and syncopation add offbeats and pushes across the bar line. Locked cells and locked bars stay.</p>
    </div>
  )
}
