import { CATALOG, STAGES } from './theory/catalog.ts'
import type { FunkStage } from './theory/model.ts'
import { setProgress } from './funkHelpers.ts'
import type { FunkStore } from './storage.ts'

type FunkLibraryProps = {
  store: FunkStore
  stage: FunkStage | 'saved'
  activeId: string
  onStage: (stage: FunkStage | 'saved') => void
  onSelect: (id: string) => void
  setStore: (update: (current: FunkStore) => FunkStore) => void
}

export function FunkLibrary({ store, stage, activeId, onStage, onSelect, setStore }: FunkLibraryProps) {
  const listed = stage === 'saved' ? store.custom : CATALOG.filter((item) => item.stage === stage)

  return (
    <aside className="fk-library" aria-label="Exercise library">
      <label className="fk-stage-select">
        Stage
        <select
          value={String(stage)}
          onChange={(event) => {
            const value = event.target.value
            onStage(value === 'saved' ? 'saved' : (Number(value) as FunkStage))
          }}
        >
          {STAGES.map((item) => (
            <option key={item.id} value={item.id}>
              {item.id}. {item.title}
            </option>
          ))}
          <option value="saved">Saved</option>
        </select>
      </label>
      <p className="fk-help">{stage === 'saved' ? 'Grooves you saved in this browser.' : STAGES[stage - 1]?.blurb}</p>
      <div className="fk-exercise-list">
        {listed.length === 0 ? <p className="fk-help">Nothing saved yet. Edit a pattern and choose Save.</p> : null}
        {listed.map((item) => {
          const mark = store.progress[item.id]
          return (
            <div key={item.id} className={item.id === activeId ? 'fk-exercise is-active' : 'fk-exercise'}>
              <button type="button" className="fk-exercise-main" onClick={() => onSelect(item.id)} aria-current={item.id === activeId ? 'true' : undefined}>
                <span>{item.name}</span>
                <small>
                  Level {item.difficulty}
                  {mark?.status ? ` · ${mark.status}` : ''}
                  {mark?.favorite ? ' · favorite' : ''}
                </small>
              </button>
              <button
                type="button"
                className={mark?.favorite ? 'fk-star is-on' : 'fk-star'}
                aria-pressed={mark?.favorite === true}
                aria-label={mark?.favorite ? `Remove ${item.name} from favorites` : `Favorite ${item.name}`}
                onClick={() => setProgress(setStore, item.id, { favorite: !mark?.favorite }, store.settings.bpm)}
              >
                ★
              </button>
            </div>
          )
        })}
      </div>
    </aside>
  )
}
