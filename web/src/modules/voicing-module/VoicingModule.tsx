import { useMemo, useState } from 'react'
import { CHORD_QUALITIES, type ChordQualityId } from '../../theory/harmony.ts'
import { KEY_OPTIONS } from '../../theory/formula.ts'
import { Button } from '../../ui/Button.tsx'
import { Field } from '../../ui/Field.tsx'
import { HearButton } from '../../ui/HearButton.tsx'
import { Panel } from '../../ui/Panel.tsx'
import { Tabs } from '../../ui/Tabs.tsx'
import { useLaunchConfig } from '../../practice/useLaunchConfig.ts'
import type { SelectedNote } from '../fretboard-module/NoteInspector.tsx'
import { NeckBoard } from '../shared/NeckBoard.tsx'
import '../shared/platform.css'
import { VOICING_STRING_SETS, buildVoicings, commonToneNames, nearestVoicing, voicingInversionLabel, type GuitarVoicing, type VoicingKind } from './theory.ts'

function inversionLabel(voicing: GuitarVoicing): string {
  const bass = [...voicing.notes].sort((a, b) => a.midi - b.midi)[0]
  return voicingInversionLabel(bass?.degreeLabel ?? '')
}

const KINDS: { id: VoicingKind; label: string }[] = [
  { id: 'close', label: 'Close' },
  { id: 'shell', label: 'Shell' },
  { id: 'drop2', label: 'Drop 2' },
  { id: 'drop3', label: 'Drop 3' },
]

export function VoicingModule() {
  const launch = useLaunchConfig()
  const [root, setRoot] = useState(launch.root ?? 'C')
  const [qualityId, setQualityId] = useState<ChordQualityId>(
    CHORD_QUALITIES.some((quality) => quality.id === launch.quality) ? (launch.quality as ChordQualityId) : 'major7',
  )
  const [kind, setKind] = useState<VoicingKind>('close')
  const [stringSet, setStringSet] = useState('5432')
  const [index, setIndex] = useState(0)
  const [nextRoot, setNextRoot] = useState('F')
  const [nextQuality, setNextQuality] = useState<ChordQualityId>('major7')
  const [selected, setSelected] = useState<SelectedNote | null>(null)

  const voicings = useMemo(() => buildVoicings(root, qualityId, kind, stringSet), [root, qualityId, kind, stringSet])
  const current = voicings[Math.min(index, Math.max(0, voicings.length - 1))] ?? null
  const nextOptions = useMemo(() => buildVoicings(nextRoot, nextQuality, kind, stringSet), [nextRoot, nextQuality, kind, stringSet])
  const next = nearestVoicing(current, nextOptions)

  return (
    <section className="platform-page" aria-label="Chord voicing explorer">
      <div className="platform-row">
        <Field label="Root">
          <select value={root} onChange={(event) => { setRoot(event.target.value); setIndex(0) }}>
            {KEY_OPTIONS.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </Field>
        <Field label="Quality">
          <select value={qualityId} onChange={(event) => { setQualityId(event.target.value as ChordQualityId); setIndex(0) }}>
            {CHORD_QUALITIES.map((quality) => (
              <option key={quality.id} value={quality.id}>{quality.label}</option>
            ))}
          </select>
        </Field>
        <Field label="String set">
          <select value={stringSet} onChange={(event) => { setStringSet(event.target.value); setIndex(0) }}>
            {VOICING_STRING_SETS.map((set) => (
              <option key={set.id} value={set.id}>{set.label}</option>
            ))}
          </select>
        </Field>
        {current ? <HearButton midis={[...current.notes].sort((a, b) => a.midi - b.midi).map((note) => note.midi)} together label="Hear voicing" /> : null}
      </div>
      <Tabs
        label="Voicing type"
        value={kind}
        items={KINDS}
        onChange={(value) => {
          setKind(value)
          setIndex(0)
          if ((value === 'drop2' || value === 'drop3') && (stringSet === '6543' || stringSet === '5432' || stringSet === '4321')) {
            setStringSet(value === 'drop2' ? '6432' : '5321')
          }
        }}
      />
      {current ? (
        <>
          <p>
            {current.symbol} · {inversionLabel(current)} · {current.notes.map((note) => `${note.name} ${note.degreeLabel}`).join(', ')}
          </p>
          <NeckBoard
            tones={current.tones}
            selected={selected}
            onSelect={setSelected}
            visibleNotes={new Set(current.visibleNotes)}
            bassKey={current.bassKey}
          />
          <div className="platform-row">
            <Button onClick={() => setIndex((value) => Math.max(0, value - 1))} disabled={index === 0}>Previous shape</Button>
            <Button onClick={() => setIndex((value) => Math.min(voicings.length - 1, value + 1))} disabled={index >= voicings.length - 1}>Next shape</Button>
            <span>{voicings.length} shapes</span>
          </div>
        </>
      ) : (
        <p>No voicing fits this string set and fret window. Try another set or a shell voicing.</p>
      )}
      <Panel label="Voice leading">
        <div className="platform-row">
          <Field label="Next root">
            <select value={nextRoot} onChange={(event) => setNextRoot(event.target.value)}>
              {KEY_OPTIONS.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </Field>
          <Field label="Next quality">
            <select value={nextQuality} onChange={(event) => setNextQuality(event.target.value as ChordQualityId)}>
              {CHORD_QUALITIES.map((quality) => (
                <option key={quality.id} value={quality.id}>{quality.label}</option>
              ))}
            </select>
          </Field>
        </div>
        {current && next ? (
          <p>
            Nearest next shape: {next.symbol} with frets {next.notes.map((note) => note.fret).join('-')}. Common tones:{' '}
            {commonToneNames(current, next).length ? commonToneNames(current, next).join(', ') : 'none'}.
          </p>
        ) : (
          <p className="platform-note">Pick a second chord to see the nearest voicing.</p>
        )}
      </Panel>
    </section>
  )
}
