import { getToneBench, toneEvents, type Timbre } from '../modules/ear-module/audio/tones.ts'
import { frequencyFromMidi } from '../modules/ear-module/theory/pitch.ts'
import { getMetronomeEngine } from '../modules/rhythm-module/audio/engine.ts'
import {
  midiChordFromPitchClasses,
  midiForPitchClass,
  midiLineFromPitchClasses,
  withOctaveAndDescent,
} from './register.ts'

export {
  midiChordFromPitchClasses,
  midiForPitchClass,
  midiLineFromPitchClasses,
  withOctaveAndDescent,
} from './register.ts'

export type PlayOptions = {
  rootMidi?: number
  together?: boolean
  duration?: number
  durations?: readonly number[]
  gap?: number
  timbre?: Timbre
  strum?: boolean
  contour?: 'as-is' | 'up-down'
}

function playFrequencies(frequencies: readonly number[], options: PlayOptions) {
  getMetronomeEngine().stop()
  const together = options.together ?? false
  const duration = options.duration ?? (together ? 0.7 : 0.42)
  const gap = options.gap ?? (together ? 0 : 0.06)
  const events = toneEvents(
    [...frequencies],
    options.timbre ?? 'guitar',
    duration,
    gap,
    together,
    undefined,
    options.durations,
  )
  if (together && (options.strum ?? true)) {
    events.forEach((event, index) => {
      event.delay = index * 0.016
    })
  }
  const bench = getToneBench()
  void bench.resume()
  bench.play(events)
}

export function playPitchClasses(pitchClasses: readonly number[], options: PlayOptions = {}) {
  const rootMidi = options.rootMidi ?? (options.together ? 48 : 60)
  let midis = options.together
    ? midiChordFromPitchClasses(pitchClasses, midiForPitchClass(pitchClasses[0] ?? 0, rootMidi))
    : midiLineFromPitchClasses(pitchClasses, rootMidi)
  if (!options.together && options.contour === 'up-down') midis = withOctaveAndDescent(midis)
  playMidiNotes(midis, options)
}

export function playMidiNotes(midis: readonly number[], options: PlayOptions = {}) {
  playFrequencies(
    midis.map((midi) => frequencyFromMidi(midi)),
    options,
  )
}

export function playMidiChords(chords: readonly (readonly number[])[], options: PlayOptions = {}) {
  getMetronomeEngine().stop()
  const duration = options.duration ?? 0.72
  const gap = options.gap ?? 0.14
  const timbre = options.timbre ?? 'guitar'
  const events = chords.flatMap((chord, chordIndex) => {
    const start = chordIndex * (duration + gap)
    return chord.map((midi, noteIndex) => ({
      frequency: frequencyFromMidi(midi),
      timbre,
      duration,
      delay: start + noteIndex * 0.016,
      gain: 0.22,
    }))
  })
  const bench = getToneBench()
  void bench.resume()
  bench.play(events)
}

export function stopPlayback() {
  getToneBench().stop()
  getMetronomeEngine().stop()
}
