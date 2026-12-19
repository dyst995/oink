import { useEffect, useState } from 'react'
import { useLaunchConfig } from '../../practice/useLaunchConfig.ts'
import { CompactMetronome } from '../rhythm-module/index.ts'
import { Button } from '../../ui/Button.tsx'
import { Field } from '../../ui/Field.tsx'
import { Panel } from '../../ui/Panel.tsx'
import { Tabs } from '../../ui/Tabs.tsx'
import { loadTechniqueStore, saveTechniqueStore, type TechniqueStore } from './storage.ts'
import { TECHNIQUE_DRILLS, type TechniqueDrillId } from './theory.ts'
import '../shared/platform.css'

export function TechniqueModule() {
  const launch = useLaunchConfig()
  const [drillId, setDrillId] = useState<TechniqueDrillId>(
    TECHNIQUE_DRILLS.some((item) => item.id === launch.drill) ? (launch.drill as TechniqueDrillId) : 'alternate',
  )
  const [bpm, setBpm] = useState(launch.bpm ? Number(launch.bpm) : 80)
  const [reps, setReps] = useState(0)
  const [store, setStore] = useState<TechniqueStore>(() => loadTechniqueStore())
  const drill = TECHNIQUE_DRILLS.find((item) => item.id === drillId) ?? TECHNIQUE_DRILLS[0]

  useEffect(() => {
    saveTechniqueStore(store)
  }, [store])

  return (
    <section className="platform-page" aria-label="Technique studio">
      <Tabs label="Technique drills" value={drillId} items={TECHNIQUE_DRILLS} onChange={setDrillId} />
      <p>{drill.task}</p>
      <CompactMetronome bpm={bpm} />
      <div className="platform-row">
        <Field label="Target BPM">
          <input type="number" min={40} max={200} value={bpm} onChange={(event) => setBpm(Number(event.target.value))} />
        </Field>
        <Field label="Clean reps">
          <input type="number" min={0} max={40} value={reps} onChange={(event) => setReps(Number(event.target.value))} />
        </Field>
        <Button
          variant="primary"
          onClick={() =>
            setStore((current) => ({
              logs: [...current.logs, { drillId, bpm, reps, at: new Date().toISOString() }].slice(-80),
            }))
          }
        >
          Save result
        </Button>
        <Button onClick={() => setBpm((value) => value + 4)}>Raise BPM</Button>
      </div>
      <Panel label="History">
        <ul className="platform-list">
          {store.logs.slice(-6).reverse().map((log) => (
            <li key={log.at}>
              <span>{TECHNIQUE_DRILLS.find((item) => item.id === log.drillId)?.label ?? log.drillId}</span>
              <span>{log.bpm} BPM · {log.reps} reps</span>
            </li>
          ))}
        </ul>
      </Panel>
    </section>
  )
}
