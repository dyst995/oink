import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CompactMetronome } from '../rhythm-module/index.ts'
import { StaffNotation } from '../rhythm-module/StaffNotation.tsx'
import { Tabs } from '../../ui/Tabs.tsx'
import { Panel } from '../../ui/Panel.tsx'
import { Field } from '../../ui/Field.tsx'
import { meterReading, ODD_METERS, READING_NOTES, READING_SIGNATURE } from './theory.ts'
import '../rhythm-module/rhythm.css'
import '../shared/platform.css'

const MODES = [
  { id: 'odd', label: 'Odd meters' },
  { id: 'poly', label: 'Polyrhythm' },
  { id: 'read', label: 'Reading' },
  { id: 'strum', label: 'Strumming' },
] as const

export function RhythmLabModule() {
  const [mode, setMode] = useState<(typeof MODES)[number]['id']>('odd')
  const [meter, setMeter] = useState('5/4')
  const signature = ODD_METERS[meter]?.signature ?? ODD_METERS['4/4'].signature

  return (
    <section className="platform-page" aria-label="Rhythm laboratory">
      <Tabs label="Rhythm laboratory" value={mode} items={MODES} onChange={setMode} />
      <CompactMetronome signature={mode === 'odd' ? signature : undefined} />
      {mode === 'odd' ? (
        <Panel label="Odd meter">
          <Field label="Meter">
            <select value={meter} onChange={(event) => setMeter(event.target.value)}>
              <option value="5/4">5/4</option>
              <option value="7/8">7/8</option>
              <option value="4/4">4/4</option>
            </select>
          </Field>
          <p>Count {meterReading(meter)}. Keep the pulse even, then place the accent where the grouping changes.</p>
        </Panel>
      ) : null}
      {mode === 'poly' ? (
        <Panel label="Three against two">
          <p>Play two even notes in the time of three. Say “pass the golden butter” while the metronome keeps quarters.</p>
          <p className="platform-tabline">{'2: |1 . 2 .|\n3: |1 . . 2 . .|'}</p>
        </Panel>
      ) : null}
      {mode === 'read' ? (
        <Panel label="Rhythm reading">
          <p>Read this bar, then play it with the click: quarter, two eighths, quarter rest, quarter.</p>
          <StaffNotation signature={READING_SIGNATURE} notes={READING_NOTES} bars={1} />
          <p className="platform-tabline">| q  e e  qr  q |</p>
        </Panel>
      ) : null}
      {mode === 'strum' ? (
        <Panel label="Strumming">
          <p>Down on the beat, up on the offbeat. Target 80 BPM, then 100. Mute the unused strings with the fretting hand.</p>
          <p className="platform-tabline">D . U . D U D U</p>
        </Panel>
      ) : null}
      <p>
        Funk grooves stay in <Link to="/funk">Funk rhythm</Link>. Use this lab for meter, grouping, and picking patterns.
      </p>
    </section>
  )
}
