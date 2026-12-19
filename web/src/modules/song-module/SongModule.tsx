import { useEffect, useMemo, useState } from 'react'
import { Button } from '../../ui/Button.tsx'
import { Field } from '../../ui/Field.tsx'
import { Panel } from '../../ui/Panel.tsx'
import { loadSongStore, saveSongStore, type SongAnalysis, type SongStore } from './storage.ts'
import { analyzeProgression } from './theory.ts'
import '../shared/platform.css'

export function SongModule() {
  const [store, setStore] = useState<SongStore>(() => loadSongStore())
  const [title, setTitle] = useState('Untitled')
  const [keyName, setKeyName] = useState('C')
  const [form, setForm] = useState('AABA')
  const [progression, setProgression] = useState('C Am Dm G')
  const analyzed = useMemo(() => analyzeProgression(keyName, progression), [keyName, progression])

  useEffect(() => {
    saveSongStore(store)
  }, [store])

  function save() {
    const song: SongAnalysis = { id: `${Date.now()}`, title, keyName, form, progression }
    setStore((current) => ({ songs: [song, ...current.songs].slice(0, 40) }))
  }

  return (
    <section className="platform-page" aria-label="Song analysis">
      <div className="platform-row">
        <Field label="Title">
          <input value={title} onChange={(event) => setTitle(event.target.value)} />
        </Field>
        <Field label="Key">
          <input value={keyName} onChange={(event) => setKeyName(event.target.value)} />
        </Field>
        <Field label="Form">
          <input value={form} onChange={(event) => setForm(event.target.value)} />
        </Field>
        <Field label="Progression">
          <input value={progression} onChange={(event) => setProgression(event.target.value)} />
        </Field>
        <Button variant="primary" onClick={save}>Save analysis</Button>
      </div>
      <Panel label="Roman numerals">
        <ul className="platform-list">
          {analyzed.map((item, index) => (
            <li key={`${item.token}-${index}`}>
              <strong>{item.token}</strong>
              <span>{item.roman}</span>
              <span>{item.chord ? item.chord.tones.map((tone) => tone.name).join(' ') : 'Could not read this chord'}</span>
              {item.chord && item.roman === '—' ? <span>Not diatonic in this key</span> : null}
            </li>
          ))}
        </ul>
      </Panel>
      <Panel label="Saved analyses">
        <ul className="platform-list">
          {store.songs.map((song) => (
            <li key={song.id}>
              <button
                type="button"
                className="ui-btn"
                onClick={() => {
                  setTitle(song.title)
                  setKeyName(song.keyName)
                  setForm(song.form)
                  setProgression(song.progression)
                }}
              >
                {song.title}
              </button>
              <span>{song.keyName} · {song.form}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </section>
  )
}
