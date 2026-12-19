import { useEffect, useMemo, useState } from 'react'
import { playMidiNotes } from '../../audio/play.ts'
import { parseFormula } from '../../theory/formula.ts'
import { parseKey } from '../../theory/pitch.ts'
import { Button } from '../../ui/Button.tsx'
import { Field } from '../../ui/Field.tsx'
import type { SelectedNote } from '../fretboard-module/NoteInspector.tsx'
import { NeckBoard } from '../shared/NeckBoard.tsx'
import { loadComposeStore, saveComposeStore, toMusicXml, type ComposeStore } from './storage.ts'
import '../shared/platform.css'

export function ComposeModule() {
  const [store, setStore] = useState<ComposeStore>(() => loadComposeStore())
  const [selected, setSelected] = useState<SelectedNote | null>(null)
  const tones = useMemo(() => parseFormula('1 2 3 4 5 6 7 8', parseKey('C')).tones, [])

  useEffect(() => {
    saveComposeStore(store)
  }, [store])

  function download(filename: string, body: string, type: string) {
    const blob = new Blob([body], { type })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section className="platform-page" aria-label="Composition workspace">
      <div className="platform-row">
        <Field label="Title">
          <input value={store.title} onChange={(event) => setStore((current) => ({ ...current, title: event.target.value }))} />
        </Field>
        <Button variant="primary" onClick={() => playMidiNotes(store.notes.map((note) => note.midi))}>Play sketch</Button>
        <Button onClick={() => setStore((current) => ({ ...current, notes: [] }))}>Clear</Button>
        <Button onClick={() => download(`${store.title}.json`, JSON.stringify(store, null, 2), 'application/json')}>Export JSON</Button>
        <Button onClick={() => download(`${store.title}.musicxml`, toMusicXml(store), 'application/xml')}>Export MusicXML</Button>
      </div>
      <p>Tap the neck to add notes. Motif: repeat the first three notes, then change the last one.</p>
      <NeckBoard
        tones={tones}
        selected={selected}
        onSelect={(note) => {
          setSelected(note)
          setStore((current) => ({
            ...current,
            notes: [...current.notes, { midi: note.string.openMidi + note.fret, beats: 1 }].slice(-32),
          }))
        }}
      />
      <p>{store.notes.map((note) => note.midi).join(' ') || 'No notes yet.'}</p>
    </section>
  )
}
