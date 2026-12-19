import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { EXERCISE_CATALOG } from '../../practice/exercise.ts'
import { launchRoute } from '../../practice/launch.ts'
import { loadPracticeStore, savePracticeStore, type PracticeStore, type Routine } from '../../practice/storage.ts'
import { Button } from '../../ui/Button.tsx'
import { Field } from '../../ui/Field.tsx'
import { Panel } from '../../ui/Panel.tsx'
import { Tabs } from '../../ui/Tabs.tsx'
import '../shared/platform.css'

export function PracticeModule() {
  const [store, setStore] = useState<PracticeStore>(() => loadPracticeStore())
  const routine = store.routines.find((item) => item.id === store.activeRoutineId) ?? store.routines[0] ?? null

  useEffect(() => {
    savePracticeStore(store)
  }, [store])

  function updateRoutine(next: Routine) {
    setStore((current) => ({
      ...current,
      routines: current.routines.map((item) => (item.id === next.id ? next : item)),
    }))
  }

  function completeSession() {
    if (!routine) return
    setStore((current) => ({
      ...current,
      history: [...current.history, { at: new Date().toISOString(), routineId: routine.id, title: routine.title }].slice(-40),
    }))
  }

  return (
    <section className="platform-page" aria-label="Practice studio">
      <Tabs
        label="Routines"
        value={routine?.id ?? ''}
        items={store.routines.map((item) => ({ id: item.id, label: item.title }))}
        onChange={(id) => setStore((current) => ({ ...current, activeRoutineId: id }))}
      />
      {routine ? (
        <Panel label={routine.title}>
          <ul className="platform-list">
            {routine.items.map((item) => (
              <li key={item.id}>
                <label>
                  <input
                    type="checkbox"
                    checked={item.done}
                    onChange={(event) =>
                      updateRoutine({
                        ...routine,
                        items: routine.items.map((entry) => (entry.id === item.id ? { ...entry, done: event.target.checked } : entry)),
                      })
                    }
                  />{' '}
                  {item.title}
                </label>
                <span>
                  {item.target.questions ? `${item.target.questions} questions` : null}
                  {item.target.reps ? `${item.target.reps} reps` : null}
                  {item.target.bpm ? ` · ${item.target.bpm} BPM` : null}
                </span>
                <Field label="Notes">
                  <input
                    value={item.notes}
                    onChange={(event) =>
                      updateRoutine({
                        ...routine,
                        items: routine.items.map((entry) => (entry.id === item.id ? { ...entry, notes: event.target.value } : entry)),
                      })
                    }
                  />
                </Field>
                <Link className="ui-btn" to={launchRoute(item)}>
                  Launch
                </Link>
              </li>
            ))}
          </ul>
          <div className="platform-row">
            <Button variant="primary" onClick={completeSession}>
              Record session
            </Button>
            <Button
              onClick={() =>
                updateRoutine({
                  ...routine,
                  items: routine.items.map((item) => ({ ...item, done: false })),
                })
              }
            >
              Reset checks
            </Button>
          </div>
        </Panel>
      ) : null}
      <Panel label="Add exercise">
        <div className="platform-row">
          {EXERCISE_CATALOG.map((exercise) => (
            <Button
              key={exercise.id}
              onClick={() => {
                if (!routine) return
                updateRoutine({
                  ...routine,
                  items: [
                    ...routine.items,
                    {
                      id: `${exercise.id}-${Date.now()}`,
                      exerciseId: exercise.id,
                      title: exercise.title,
                      route: exercise.route,
                      target: exercise.target,
                      notes: '',
                      done: false,
                      lastBpm: exercise.target.bpm ?? null,
                    },
                  ],
                })
              }}
            >
              {exercise.title}
            </Button>
          ))}
        </div>
      </Panel>
      {store.history.length ? (
        <p className="platform-note">Last session: {store.history[store.history.length - 1]?.title}</p>
      ) : null}
    </section>
  )
}
