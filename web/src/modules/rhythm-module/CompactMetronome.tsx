import { useEffect } from 'react'
import { MetronomeProvider, useTransport } from './MetronomeContext.tsx'
import { loadStore, saveStore } from './storage.ts'
import { usePracticeControls } from './usePracticeControls.ts'
import { beatUnitLabel, clampBpm, meterLabel, type TimeSignature } from './theory/duration.ts'
import { buildMetronomeSpec } from './theory/spec.ts'
import { placeInBar } from './theory/schedule.ts'
import './rhythm.css'

/** Small transport for other modules. Uses the same singleton engine. */
export function CompactMetronome({ signature, bpm }: { signature?: TimeSignature; bpm?: number }) {
  return (
    <MetronomeProvider>
      <CompactBody signature={signature} bpm={bpm} />
    </MetronomeProvider>
  )
}

function CompactBody({ signature, bpm }: { signature?: TimeSignature; bpm?: number }) {
  const { settings, update, read, playing, start, stop, tapTempo, changeBpm } = usePracticeControls()
  const snap = useTransport()
  const displaySignature = signature ?? settings.signature
  const displayBpm = bpm != null ? clampBpm(bpm) : settings.bpm
  const place = snap.playing && !snap.waiting ? placeInBar(snap.tick, displaySignature, settings.parts) : null

  useEffect(() => {
    if (bpm == null) return
    const previousBpm = read().bpm
    update({ bpm: clampBpm(bpm) })
    return () => {
      update({ bpm: previousBpm })
      const store = loadStore()
      saveStore({ ...store, settings: { ...store.settings, bpm: previousBpm } })
    }
  }, [bpm])

  function readPlayback() {
    const current = read()
    return {
      ...current,
      signature: displaySignature,
      bpm: displayBpm,
      accentMap: signature ? null : current.accentMap,
    }
  }

  return (
    <div className="rh-compact" aria-label="Compact metronome">
      <div className="rh-compact-row">
        <button type="button" className="rh-btn rh-btn-primary" onClick={() => (playing ? stop() : start(buildMetronomeSpec(readPlayback)))}>
          {playing ? 'Stop' : 'Start'}
        </button>
        <button type="button" className="rh-btn" onClick={() => changeBpm(-1)} aria-label="Slower">
          −
        </button>
        <input
          className="rh-bpm-input"
          type="number"
          min={20}
          max={300}
          value={displayBpm}
          aria-label="BPM"
          onChange={(event) => update({ bpm: clampBpm(Number(event.target.value)) })}
        />
        <button type="button" className="rh-btn" onClick={() => changeBpm(1)} aria-label="Faster">
          +
        </button>
        <button type="button" className="rh-btn" onClick={tapTempo}>
          Tap
        </button>
      </div>
      <p className="rh-help">
        {meterLabel(displaySignature)} · {beatUnitLabel(displaySignature)}
        {place ? ` · beat ${place.beat + 1}` : ''}
      </p>
    </div>
  )
}
