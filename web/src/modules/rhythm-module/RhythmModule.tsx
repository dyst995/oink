import { useState } from 'react'
import { getMetronomeEngine } from './audio/engine.ts'
import { MetronomePanel } from './MetronomePanel.tsx'
import { MetronomeProvider } from './MetronomeContext.tsx'
import { PatternTrainer } from './PatternTrainer.tsx'
import { RecognitionTrainer } from './RecognitionTrainer.tsx'
import { SubdivisionTrainer } from './SubdivisionTrainer.tsx'
import './rhythm.css'

type Mode = 'metro' | 'subdivision' | 'pattern' | 'recognition'

const MODES: { id: Mode; label: string }[] = [
  { id: 'metro', label: 'Metronome' },
  { id: 'subdivision', label: 'Subdivisions' },
  { id: 'pattern', label: 'Patterns' },
  { id: 'recognition', label: 'Recognition' },
]

export function RhythmModule() {
  const [mode, setMode] = useState<Mode>('metro')

  return (
    <MetronomeProvider>
      <section className="rhythm-module" aria-label="Metronome and rhythm">
        <div className="rh-chip-row" role="tablist" aria-label="Rhythm modes">
          {MODES.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              className={mode === item.id ? 'rh-chip is-active' : 'rh-chip'}
              aria-selected={mode === item.id}
              onClick={() => {
                getMetronomeEngine().stop()
                setMode(item.id)
              }}
            >
              {item.label}
            </button>
          ))}
        </div>

        {mode === 'metro' ? <MetronomePanel /> : null}
        {mode === 'subdivision' ? <SubdivisionTrainer /> : null}
        {mode === 'pattern' ? <PatternTrainer /> : null}
        {mode === 'recognition' ? <RecognitionTrainer /> : null}
      </section>
    </MetronomeProvider>
  )
}
