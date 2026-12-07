import { useMemo, useState } from 'react'
import {
  CHORDS,
  RIFFS,
  TUNING_PAIRS,
  chordNotes,
  guitarFrequency,
  inTuneGuitar,
  riffFrequencies,
  stringsOutOfTune,
  type VirtualGuitar,
} from '../theory/guitar.ts'
import { createRandom, detuneGuitar, levelBounds } from '../theory/exercises.ts'
import { classifyCents, noteName, openMidi } from '../theory/pitch.ts'
import type { EarSettings } from '../storage.ts'
import type { Trial } from '../theory/stats.ts'
import { playFrequencies } from './shared.tsx'

type DetectMode = 'open' | 'chord' | 'riff' | 'diagnosis'

export function GuitarPanel({
  mode,
  settings,
  onTrial,
}: {
  mode: 'relative' | 'detect'
  settings: EarSettings
  onTrial: (trial: Trial) => void
}) {
  return mode === 'relative' ? <Relative settings={settings} onTrial={onTrial} /> : <Detect settings={settings} onTrial={onTrial} />
}

function Relative({ settings, onTrial }: { settings: EarSettings; onTrial: (trial: Trial) => void }) {
  const [seed, setSeed] = useState(8)
  const [setup, setSetup] = useState<'one' | 'many' | 'from-low-e' | 'all'>('from-low-e')
  const [pair, setPair] = useState(0)
  const bounds = levelBounds(settings.level, settings.customMin, settings.customMax, settings.custom)
  const started = useMemo(() => detuneGuitar(createRandom(seed), setup, bounds.min, bounds.max), [seed, setup, bounds.min, bounds.max])
  const token = `${seed}:${setup}:${bounds.min}:${bounds.max}`
  const [draft, setDraft] = useState<{ token: string; cents: VirtualGuitar['cents'] } | null>(null)
  const [finished, setFinished] = useState<string | null>(null)
  const guitar = draft?.token === token ? { cents: draft.cents } : started
  const done = finished === token
  const current = TUNING_PAIRS[pair] ?? TUNING_PAIRS[0]

  function nudge(string: number, delta: number) {
    setDraft({ token, cents: { ...guitar.cents, [string]: (guitar.cents[string] ?? 0) + delta } })
  }

  function submit() {
    if (done) return
    setFinished(token)
    const worst = Math.max(...[1, 2, 3, 4, 5, 6].map((string) => Math.abs(guitar.cents[string] ?? 0)))
    const initial = Math.max(...[1, 2, 3, 4, 5, 6].map((string) => Math.abs(started.cents[string] ?? 0)))
    onTrial({
      at: new Date().toISOString(),
      skill: 'relative',
      correct: worst <= settings.tolerance,
      cents: initial,
      initialError: initial,
      finalError: worst,
    })
  }

  return (
    <article className="ear-card">
      <h2>Tune from a neighboring string</h2>
      <p>
        The usual method compares a fretted note with the next open string. A detuned string stays detuned at every fret.
        The fretted note is not a separate perfect pitch.
      </p>
      <label>
        Starting point
        <select
          value={setup}
          onChange={(event) => {
            setSetup(event.target.value as typeof setup)
            setSeed((value) => value + 1)
          }}
        >
          <option value="one">One string is off</option>
          <option value="many">A few strings are off</option>
          <option value="from-low-e">Low E is correct. Tune the rest from it.</option>
          <option value="all">Every string is off. Use the external reference.</option>
        </select>
      </label>
      <div className="ear-row">
        {TUNING_PAIRS.map((item, index) => (
          <button key={item.label} type="button" className={index === pair ? 'is-active' : ''} onClick={() => setPair(index)}>
            {index + 1}
          </button>
        ))}
      </div>
      <p>{current.label}</p>
      <div className="ear-row">
        <button type="button" onClick={() => playFrequencies([guitarFrequency(guitar, current.from, current.fret, settings.a4)], settings)}>Fretted reference</button>
        <button type="button" onClick={() => playFrequencies([guitarFrequency(guitar, current.to, 0, settings.a4)], settings)}>Open target</button>
        <button type="button" onClick={() => playFrequencies([
          guitarFrequency(guitar, current.from, current.fret, settings.a4),
          guitarFrequency(guitar, current.to, 0, settings.a4),
        ], settings, true)}>Both</button>
        <button type="button" onClick={() => playFrequencies([guitarFrequency(inTuneGuitar(), 6, 0, settings.a4)], settings)}>External low E</button>
      </div>
      <StringList guitar={guitar} done={done} onNudge={nudge} onPlay={(string) => playFrequencies([guitarFrequency(guitar, string, 0, settings.a4)], settings)} />
      <button type="button" onClick={submit} disabled={done}>Submit the guitar</button>
      {done ? <Result started={started} guitar={guitar} tolerance={settings.tolerance} onNext={() => setSeed((value) => value + 1)} /> : null}
    </article>
  )
}

function Detect({ settings, onTrial }: { settings: EarSettings; onTrial: (trial: Trial) => void }) {
  const [kind, setKind] = useState<DetectMode>('open')
  return (
    <article className="ear-card">
      <h2>Find the out-of-tune string</h2>
      <p>Listen first. You can play strings one at a time before you commit. Nothing is colored to give the answer away.</p>
      <div className="ear-row">
        {(['open', 'chord', 'riff', 'diagnosis'] as const).map((item) => (
          <button key={item} type="button" className={kind === item ? 'is-active' : ''} onClick={() => setKind(item)}>
            {item === 'open' ? 'Open strings' : item === 'chord' ? 'Chords' : item === 'riff' ? 'A short phrase' : 'Full check'}
          </button>
        ))}
      </div>
      {kind === 'open' ? <OpenDetect settings={settings} onTrial={onTrial} /> : null}
      {kind === 'chord' ? <ChordDetect settings={settings} onTrial={onTrial} /> : null}
      {kind === 'riff' ? <RiffDetect settings={settings} onTrial={onTrial} /> : null}
      {kind === 'diagnosis' ? <Diagnosis settings={settings} onTrial={onTrial} /> : null}
    </article>
  )
}

function OpenDetect({ settings, onTrial }: { settings: EarSettings; onTrial: (trial: Trial) => void }) {
  const [seed, setSeed] = useState(15)
  const [picked, setPicked] = useState<number | null>(null)
  const [direction, setDirection] = useState<string | null>(null)
  const bounds = levelBounds(settings.level, settings.customMin, settings.customMax, settings.custom)
  const guitar = useMemo(() => detuneGuitar(createRandom(seed), 'one', bounds.min, bounds.max), [seed, bounds.min, bounds.max])
  const bad = stringsOutOfTune(guitar, 0)[0] ?? 6
  const cents = guitar.cents[bad] ?? 0
  function choose(string: number) {
    if (picked != null) return
    setPicked(string)
    onTrial({ at: new Date().toISOString(), skill: 'detect', correct: string === bad, cents: Math.abs(cents), string: bad, direction: classifyCents(cents, settings.tolerance) })
  }
  function chooseDirection(choice: string) {
    if (direction) return
    setDirection(choice)
    onTrial({ at: new Date().toISOString(), skill: 'detect', correct: choice === classifyCents(cents, settings.tolerance), cents: Math.abs(cents), string: bad, direction: classifyCents(cents, settings.tolerance) })
  }
  return (
    <div className="ear-stack">
      <button type="button" className="ear-play" onClick={() => playFrequencies([6, 5, 4, 3, 2, 1].map((string) => guitarFrequency(guitar, string, 0, settings.a4)), settings)}>Play all six</button>
      <StringList guitar={guitar} done={false} onPlay={(string) => playFrequencies([guitarFrequency(guitar, string, 0, settings.a4)], settings)} onPick={choose} picked={picked} />
      {picked != null ? (
        <div className="ear-feedback">
          <p>{picked === bad ? 'That is the string.' : `It was string ${bad}.`}</p>
          <p>Is it sharp or flat?</p>
          <div className="ear-row">
            <button type="button" onClick={() => chooseDirection('sharp')} disabled={direction != null}>Sharp</button>
            <button type="button" onClick={() => chooseDirection('flat')} disabled={direction != null}>Flat</button>
          </div>
          {direction ? <p>{direction === classifyCents(cents, settings.tolerance) ? 'Correct.' : 'The other direction.'} {cents.toFixed(1)} cents.</p> : null}
          {direction ? <button type="button" onClick={() => { setPicked(null); setDirection(null); setSeed((value) => value + 1) }}>Next</button> : null}
        </div>
      ) : null}
    </div>
  )
}

function ChordDetect({ settings, onTrial }: { settings: EarSettings; onTrial: (trial: Trial) => void }) {
  const [seed, setSeed] = useState(21)
  const [answer, setAnswer] = useState<string | null>(null)
  const [stringPick, setStringPick] = useState<number | null>(null)
  const bounds = levelBounds(settings.level, settings.customMin, settings.customMax, settings.custom)
  const made = useMemo(() => {
    const random = createRandom(seed)
    const chord = CHORDS[Math.floor(random() * CHORDS.length)] ?? CHORDS[0]
    const guitar = inTuneGuitar()
    const tuned = random() < 0.34
    const voiced = chord.frets.flatMap((fret, index) => (fret < 0 ? [] : [6 - index]))
    const bad = voiced[Math.floor(random() * voiced.length)] ?? 1
    if (!tuned) guitar.cents[bad] = (random() < 0.5 ? -1 : 1) * (bounds.min + random() * Math.max(1, bounds.max - bounds.min))
    return { chord, guitar, tuned, bad }
  }, [seed, bounds.min, bounds.max])
  const notes = chordNotes(made.guitar, made.chord.id, settings.a4)
  function judge(choice: string) {
    if (answer) return
    setAnswer(choice)
    onTrial({ at: new Date().toISOString(), skill: 'detect', correct: (choice === 'yes') === made.tuned, cents: Math.abs(made.guitar.cents[made.bad] ?? 0) })
  }
  return (
    <div className="ear-stack">
      <p>{made.chord.name}. Does this chord sound in tune?</p>
      <button type="button" onClick={() => playFrequencies(notes.map((note) => note.frequency), settings, true)}>Play the chord</button>
      <div className="ear-row">
        {notes.map((note) => (
          <button key={note.string} type="button" onClick={() => playFrequencies([note.frequency], settings)}>String {note.string}</button>
        ))}
      </div>
      <div className="ear-row">
        <button type="button" onClick={() => judge('yes')} disabled={answer != null}>In tune</button>
        <button type="button" onClick={() => judge('no')} disabled={answer != null}>Out of tune</button>
      </div>
      {answer && !made.tuned ? (
        <div className="ear-row">
          {notes.map((note) => (
            <button key={note.string} type="button" onClick={() => setStringPick(note.string)} disabled={stringPick != null}>String {note.string} is off</button>
          ))}
        </div>
      ) : null}
      {answer ? (
        <p className="ear-feedback">
          {made.tuned ? 'It was in tune.' : `String ${made.bad} was ${(made.guitar.cents[made.bad] ?? 0).toFixed(1)} cents off.`}
          {stringPick != null ? (stringPick === made.bad ? ' You found it.' : ' That was a different string.') : ''}
        </p>
      ) : null}
      {answer && (made.tuned || stringPick != null) ? <button type="button" onClick={() => { setAnswer(null); setStringPick(null); setSeed((value) => value + 1) }}>Next</button> : null}
    </div>
  )
}

function RiffDetect({ settings, onTrial }: { settings: EarSettings; onTrial: (trial: Trial) => void }) {
  const [seed, setSeed] = useState(28)
  const [picked, setPicked] = useState<number | null>(null)
  const [offset, setOffset] = useState(0)
  const [done, setDone] = useState(false)
  const bounds = levelBounds(settings.level, settings.customMin, settings.customMax, settings.custom)
  const made = useMemo(() => {
    const random = createRandom(seed)
    const riff = RIFFS[Math.floor(random() * RIFFS.length)] ?? RIFFS[0]
    const used = [...new Set(riff.notes.map((note) => note.string))]
    const bad = used[Math.floor(random() * used.length)] ?? 6
    const guitar = inTuneGuitar()
    guitar.cents[bad] = (random() < 0.5 ? -1 : 1) * (bounds.min + random() * Math.max(1, bounds.max - bounds.min))
    return { riff, guitar, bad }
  }, [seed, bounds.min, bounds.max])
  const currentCents = (made.guitar.cents[made.bad] ?? 0) + (picked === made.bad ? offset : 0)
  const guitar = { cents: { ...made.guitar.cents, [made.bad]: currentCents } }
  function submitFix() {
    if (done || picked == null) return
    setDone(true)
    const final = Math.abs(picked === made.bad ? currentCents : (made.guitar.cents[made.bad] ?? 0))
    onTrial({
      at: new Date().toISOString(),
      skill: 'detect',
      correct: picked === made.bad && final <= settings.tolerance,
      cents: Math.abs(made.guitar.cents[made.bad] ?? 0),
      string: made.bad,
      initialError: Math.abs(made.guitar.cents[made.bad] ?? 0),
      finalError: final,
    })
  }
  return (
    <div className="ear-stack">
      <p>{made.riff.name}. One string in the phrase is off. Name it, then tune it.</p>
      <button type="button" onClick={() => playFrequencies(riffFrequencies(made.guitar, made.riff.notes, settings.a4), settings)}>Play the phrase</button>
      <div className="ear-row">
        {[6, 5, 4, 3, 2, 1].map((string) => (
          <button key={string} type="button" onClick={() => { setPicked(string); setOffset(0) }} disabled={done}>String {string}</button>
        ))}
      </div>
      {picked != null ? (
        <div className="ear-row">
          <button type="button" onClick={() => setOffset((value) => value + 5)}>Tighten</button>
          <button type="button" onClick={() => setOffset((value) => value - 5)}>Loosen</button>
          <button type="button" onClick={() => setOffset((value) => value + 1)}>Fine tighten</button>
          <button type="button" onClick={() => setOffset((value) => value - 1)}>Fine loosen</button>
          <button type="button" onClick={() => playFrequencies([guitarFrequency(picked === made.bad ? guitar : made.guitar, picked, 0, settings.a4)], settings)}>Play it</button>
          <button type="button" onClick={submitFix} disabled={done}>Submit</button>
        </div>
      ) : null}
      {done ? <p className="ear-feedback">{picked === made.bad ? 'Right string.' : `It was string ${made.bad}.`} Remaining error {Math.abs(currentCents).toFixed(1)} cents.</p> : null}
      {done ? <button type="button" onClick={() => { setDone(false); setPicked(null); setOffset(0); setSeed((value) => value + 1) }}>Next</button> : null}
    </div>
  )
}

function Diagnosis({ settings, onTrial }: { settings: EarSettings; onTrial: (trial: Trial) => void }) {
  const [seed, setSeed] = useState(33)
  const [choice, setChoice] = useState<string | null>(null)
  const [picked, setPicked] = useState<number[]>([])
  const [guitar, setGuitar] = useState<VirtualGuitar | null>(null)
  const [done, setDone] = useState(false)
  const bounds = levelBounds(settings.level, settings.customMin, settings.customMax, settings.custom)
  const started = useMemo(() => {
    const random = createRandom(seed)
    if (random() < 0.25) return inTuneGuitar()
    return detuneGuitar(random, 'many', bounds.min, bounds.max)
  }, [seed, bounds.min, bounds.max])
  const live = guitar ?? started
  const bad = stringsOutOfTune(started, settings.tolerance)
  function submit() {
    if (done || !choice) return
    setDone(true)
    const found = bad.length === picked.length && bad.every((string) => picked.includes(string))
    const tuned = [1, 2, 3, 4, 5, 6].every((string) => Math.abs(live.cents[string] ?? 0) <= settings.tolerance)
    const correct = (bad.length === 0 && choice === 'in') || (choice === 'out' && found && tuned)
    const initial = Math.max(0, ...bad.map((string) => Math.abs(started.cents[string] ?? 0)))
    const finalError = Math.max(...[1, 2, 3, 4, 5, 6].map((string) => Math.abs(live.cents[string] ?? 0)))
    onTrial({ at: new Date().toISOString(), skill: 'detect', correct, cents: initial, initialError: initial, finalError })
  }
  return (
    <div className="ear-stack">
      <p>Listen to the open strings and the external low E. Decide whether the guitar is out of tune, which strings, and then correct them.</p>
      <div className="ear-row">
        <button type="button" onClick={() => playFrequencies([6, 5, 4, 3, 2, 1].map((string) => guitarFrequency(live, string, 0, settings.a4)), settings)}>Open strings</button>
        <button type="button" onClick={() => playFrequencies([guitarFrequency(inTuneGuitar(), 6, 0, settings.a4)], settings)}>External low E</button>
      </div>
      <div className="ear-row">
        <button type="button" onClick={() => setChoice('in')} disabled={choice != null}>In tune</button>
        <button type="button" onClick={() => setChoice('out')} disabled={choice != null}>Out of tune</button>
      </div>
      {choice === 'out' ? (
        <>
          <p>Select every string that is off, then tune the guitar.</p>
          <div className="ear-row">
            {[6, 5, 4, 3, 2, 1].map((string) => (
              <button key={string} type="button" aria-pressed={picked.includes(string)} onClick={() => setPicked((current) => current.includes(string) ? current.filter((item) => item !== string) : [...current, string])}>
                String {string}
              </button>
            ))}
          </div>
          <StringList
            guitar={live}
            done={done}
            onNudge={(string, delta) => setGuitar({ cents: { ...live.cents, [string]: (live.cents[string] ?? 0) + delta } })}
            onPlay={(string) => playFrequencies([guitarFrequency(live, string, 0, settings.a4)], settings)}
          />
        </>
      ) : null}
      {choice ? <button type="button" onClick={submit} disabled={done}>Submit</button> : null}
      {done ? <p className="ear-feedback">{bad.length ? `Strings ${bad.join(', ')} were off.` : 'The guitar was already in tune.'}</p> : null}
      {done ? <button type="button" onClick={() => { setDone(false); setChoice(null); setPicked([]); setGuitar(null); setSeed((value) => value + 1) }}>Next</button> : null}
    </div>
  )
}

function StringList({
  guitar,
  done,
  picked,
  onNudge,
  onPlay,
  onPick,
}: {
  guitar: VirtualGuitar
  done: boolean
  picked?: number | null
  onNudge?: (string: number, delta: number) => void
  onPlay: (string: number) => void
  onPick?: (string: number) => void
}) {
  return (
    <ol className="ear-strings">
      {[6, 5, 4, 3, 2, 1].map((string) => (
        <li key={string}>
          <span>String {string}</span>
          <strong>{noteName(openMidi(string))}</strong>
          <button type="button" onClick={() => onPlay(string)}>Play</button>
          {onPick ? <button type="button" onClick={() => onPick(string)} disabled={picked != null}>This one</button> : null}
          {onNudge ? (
            <>
              <button type="button" onClick={() => onNudge(string, 5)} aria-label={`Tighten string ${string}`}>Tighten</button>
              <button type="button" onClick={() => onNudge(string, -5)} aria-label={`Loosen string ${string}`}>Loosen</button>
              <button type="button" onClick={() => onNudge(string, 1)} aria-label={`Fine tighten string ${string}`}>Fine up</button>
              <button type="button" onClick={() => onNudge(string, -1)} aria-label={`Fine loosen string ${string}`}>Fine down</button>
            </>
          ) : null}
          {done ? <span>{(guitar.cents[string] ?? 0).toFixed(1)} cents</span> : null}
        </li>
      ))}
    </ol>
  )
}

function Result({ started, guitar, tolerance, onNext }: { started: VirtualGuitar; guitar: VirtualGuitar; tolerance: number; onNext: () => void }) {
  return (
    <div className="ear-feedback">
      <ul>
        {[6, 5, 4, 3, 2, 1].map((string) => (
          <li key={string}>
            String {string}: started {(started.cents[string] ?? 0).toFixed(1)} cents, finished {(guitar.cents[string] ?? 0).toFixed(1)} cents.
          </li>
        ))}
      </ul>
      <p>{[1, 2, 3, 4, 5, 6].every((string) => Math.abs(guitar.cents[string] ?? 0) <= tolerance) ? 'Every string is inside the tolerance.' : 'At least one string is still outside the tolerance.'}</p>
      <button type="button" onClick={onNext}>Next guitar</button>
    </div>
  )
}
