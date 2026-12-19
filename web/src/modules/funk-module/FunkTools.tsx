import type { RefObject } from 'react'
import { generateGroove } from './theory/generate.ts'
import { blankGroove, GROOVE_FILE_KIND, type FunkGroove, type FunkStage } from './theory/model.ts'
import { beginnerLadder, oneTempoPerBar, spansFromRecipe } from './theory/tempoPlan.ts'
import { GeneratorForm } from './GeneratorForm.tsx'
import { applySpans, download, importText, omit, replaceSpan, slug } from './funkHelpers.ts'
import { workingGroove, type ExerciseProgress, type FunkSettings, type FunkStore } from './storage.ts'

type Recipe = { start: number; step: number; barsEach: number; count: number; fast: number }

type FunkToolsProps = {
  store: FunkStore
  groove: FunkGroove
  progress: ExerciseProgress
  recipe: Recipe
  notice: string
  fileRef: RefObject<HTMLInputElement | null>
  setStore: (update: (current: FunkStore) => FunkStore) => void
  setNotice: (notice: string) => void
  setStage: (stage: FunkStage | 'saved') => void
  setRecipe: (recipe: Recipe) => void
  setSelectedBar: (bar: number) => void
  patchSettings: (patch: Partial<FunkSettings>) => void
  edit: (mutate: (groove: FunkGroove) => void) => void
  saveCopy: () => void
}

export function FunkTools({
  store,
  groove,
  progress,
  recipe,
  notice,
  fileRef,
  setStore,
  setNotice,
  setStage,
  setRecipe,
  setSelectedBar,
  patchSettings,
  edit,
  saveCopy,
}: FunkToolsProps) {
  return (
    <>
      <div className="fk-edit-row">
        <button
          type="button"
          onClick={() => {
            setStore((current) => {
              const next = workingGroove(current)
              if (!next || next.bars.length >= 8) return current
              const coveredAll = current.settings.loopEnd >= next.bars.length - 1
              const last = next.bars[next.bars.length - 1]
              if (last) next.bars.push(structuredClone(last))
              return {
                ...current,
                drafts: { ...current.drafts, [next.id]: next },
                settings: coveredAll ? { ...current.settings, loopEnd: next.bars.length - 1 } : current.settings,
              }
            })
          }}
          disabled={groove.bars.length >= 8}
        >
          Add bar
        </button>
        <button type="button" onClick={saveCopy}>Save</button>
        <button
          type="button"
          onClick={() => {
            setStore((current) => ({ ...current, drafts: omit(current.drafts, groove.id) }))
            setNotice('Reset to the saved pattern.')
          }}
        >
          Reset
        </button>
        <button
          type="button"
          onClick={() => {
            const created = blankGroove()
            setStore((current) => ({
              ...current,
              custom: [created, ...current.custom].slice(0, 40),
              settings: { ...current.settings, activeId: created.id, loopStart: 0, loopEnd: 0 },
            }))
            setStage('saved')
            setSelectedBar(0)
          }}
        >
          New groove
        </button>
      </div>
      {notice ? <p className="fk-notice">{notice}</p> : null}

      <details className="fk-panel">
        <summary>Tempo sequence</summary>
        <div className="fk-stack">
          <div className="fk-tool-row">
            <button type="button" className={store.settings.tempo.kind === 'steady' ? 'fk-chip is-active' : 'fk-chip'} onClick={() => patchSettings({ tempo: { ...store.settings.tempo, kind: 'steady' } })}>
              One tempo
            </button>
            <button type="button" className={store.settings.tempo.kind === 'bars' ? 'fk-chip is-active' : 'fk-chip'} onClick={() => patchSettings({ tempo: { ...store.settings.tempo, kind: 'bars' } })}>
              Bar tempos
            </button>
          </div>
          <div className="fk-recipe">
            <label>Start<input type="number" min={20} max={300} value={recipe.start} onChange={(event) => setRecipe({ ...recipe, start: Number(event.target.value) })} /></label>
            <label>Step<input type="number" min={1} max={40} value={recipe.step} onChange={(event) => setRecipe({ ...recipe, step: Number(event.target.value) })} /></label>
            <label>Bars each<input type="number" min={1} max={16} value={recipe.barsEach} onChange={(event) => setRecipe({ ...recipe, barsEach: Number(event.target.value) })} /></label>
            <label>Steps<input type="number" min={1} max={12} value={recipe.count} onChange={(event) => setRecipe({ ...recipe, count: Number(event.target.value) })} /></label>
            <label>Fast<input type="number" min={20} max={300} value={recipe.fast} onChange={(event) => setRecipe({ ...recipe, fast: Number(event.target.value) })} /></label>
          </div>
          <div className="fk-tool-row">
            <button type="button" onClick={() => applySpans(patchSettings, store.settings, spansFromRecipe({ kind: 'ascending', ...recipe }, store.settings.bpm))}>Ascending</button>
            <button type="button" onClick={() => applySpans(patchSettings, store.settings, spansFromRecipe({ kind: 'descending', ...recipe }, store.settings.bpm))}>Descending</button>
            <button type="button" onClick={() => applySpans(patchSettings, store.settings, spansFromRecipe({ kind: 'pyramid', ...recipe }, store.settings.bpm))}>Pyramid</button>
            <button type="button" onClick={() => applySpans(patchSettings, store.settings, spansFromRecipe({ kind: 'alternating', slow: recipe.start, fast: recipe.fast, barsEach: recipe.barsEach, count: recipe.count }, store.settings.bpm))}>Alternating</button>
            <button type="button" onClick={() => applySpans(patchSettings, store.settings, beginnerLadder())}>50 to 70 ladder</button>
            <button type="button" onClick={() => applySpans(patchSettings, store.settings, oneTempoPerBar(groove.bars.length, store.settings.bpm))}>One tempo per bar</button>
          </div>
          <label className="fk-check">
            <input type="checkbox" checked={store.settings.tempo.loop} onChange={(event) => patchSettings({ tempo: { ...store.settings.tempo, loop: event.target.checked } })} />
            Repeat the progression
          </label>
          <ol className="fk-spans">
            {store.settings.tempo.spans.map((span, index) => (
              <li key={index}>
                <label>
                  Bars
                  <input
                    type="number"
                    min={1}
                    max={64}
                    value={span.bars}
                    onChange={(event) => patchSettings({ tempo: { ...store.settings.tempo, kind: 'bars', spans: replaceSpan(store.settings.tempo.spans, index, { bars: Number(event.target.value) }) } })}
                  />
                </label>
                <label>
                  BPM
                  <input
                    type="number"
                    min={20}
                    max={300}
                    value={span.bpm}
                    onChange={(event) => patchSettings({ tempo: { ...store.settings.tempo, kind: 'bars', spans: replaceSpan(store.settings.tempo.spans, index, { bpm: Number(event.target.value) }) } })}
                  />
                </label>
                <button type="button" onClick={() => patchSettings({ tempo: { ...store.settings.tempo, spans: store.settings.tempo.spans.filter((_, item) => item !== index) } })} disabled={store.settings.tempo.spans.length <= 1}>
                  Remove
                </button>
              </li>
            ))}
          </ol>
          <button
            type="button"
            onClick={() => patchSettings({ tempo: { ...store.settings.tempo, kind: 'bars', spans: [...store.settings.tempo.spans, { bars: 4, bpm: store.settings.bpm }] } })}
            disabled={store.settings.tempo.spans.length >= 24}
          >
            Add tempo
          </button>
        </div>
      </details>

      <details className="fk-panel">
        <summary>Generate a rhythm</summary>
        <GeneratorForm
          options={store.generator}
          onChange={(generator) => setStore((current) => ({ ...current, generator }))}
          onGenerate={(options) => {
            const next = generateGroove(options, groove)
            setStore((current) => ({ ...current, generator: options, drafts: { ...current.drafts, [next.id]: next } }))
            setNotice('Generated a new pattern in the unlocked cells.')
          }}
        />
      </details>

      <details className="fk-panel">
        <summary>Save, rename, import</summary>
        <div className="fk-stack">
          <label>
            Name
            <input value={groove.name} onChange={(event) => edit((next) => { next.name = event.target.value })} />
          </label>
          <label>
            Collection
            <input value={groove.collection} onChange={(event) => edit((next) => { next.collection = event.target.value })} />
          </label>
          <label>
            Notes
            <textarea rows={3} value={groove.coaching} onChange={(event) => edit((next) => { next.coaching = event.target.value })} />
          </label>
          <div className="fk-tool-row">
            <button type="button" onClick={() => download(`${slug(groove.name)}.json`, JSON.stringify({ kind: GROOVE_FILE_KIND, version: 1, groove, tempo: store.settings.tempo }, null, 2))}>
              Export this groove
            </button>
            <button type="button" onClick={() => download('funk-grooves.json', JSON.stringify({ kind: GROOVE_FILE_KIND, version: 1, grooves: store.custom }, null, 2))} disabled={store.custom.length === 0}>
              Export saved
            </button>
            <button type="button" onClick={() => fileRef.current?.click()}>Import</button>
            <input
              ref={fileRef}
              className="fk-visually-hidden"
              type="file"
              accept="application/json,.json"
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ''
                if (!file) return
                void file.text().then((text) => importText(text, setStore, setNotice, setStage)).catch(() => setNotice('That file could not be read.'))
              }}
            />
          </div>
        </div>
      </details>

      <details className="fk-panel">
        <summary>Practice log</summary>
        <p className="fk-help">
          {progress.bars} bars and {progress.reps} passes recorded. Mastery stays where you set it.
          {progress.lastAt ? ` Last session ${progress.lastAt.slice(0, 10)}.` : ''}
        </p>
        <ul className="fk-history">
          {store.history.slice().reverse().slice(0, 8).map((entry, index) => (
            <li key={`${entry.at}-${index}`}>
              {entry.name}: {entry.bars} bars, {entry.reps} passes, {entry.bpm} BPM
            </li>
          ))}
        </ul>
        <button type="button" className="fk-chip" onClick={() => setStage('saved')}>
          Favorites live in Saved and on each exercise star.
        </button>
      </details>
    </>
  )
}
