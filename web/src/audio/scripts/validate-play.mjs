import assert from 'node:assert/strict'
import {
  midiChordFromPitchClasses,
  midiForPitchClass,
  midiLineFromPitchClasses,
  withOctaveAndDescent,
} from '../register.ts'
import { progressionChords, progressionMidi } from '../../modules/ear-module/theory/harmonyDrills.ts'
import { estimateFrequency, renderPluckedString } from '../pluck.ts'

assert.equal(midiForPitchClass(0, 60), 60)
assert.equal(midiForPitchClass(5, 60), 65)
assert.deepEqual(midiLineFromPitchClasses([0, 2, 4, 5, 7, 9, 11], 60), [60, 62, 64, 65, 67, 69, 71])
assert.deepEqual(midiLineFromPitchClasses([5, 7, 9, 10, 0, 2, 4], 60), [65, 67, 69, 70, 72, 74, 76])
assert.deepEqual(midiLineFromPitchClasses([4, 7, 0], 60), [64, 67, 72])
assert.deepEqual(midiChordFromPitchClasses([5, 9, 0], 53), [53, 57, 60])
assert.deepEqual(midiChordFromPitchClasses([7, 11, 2], 48), [55, 59, 62])
assert.deepEqual(withOctaveAndDescent([60, 62, 64, 65, 67, 69, 71]), [60, 62, 64, 65, 67, 69, 71, 72, 71, 69, 67, 65, 64, 62, 60])
assert.deepEqual(progressionChords(60, 'I-IV-V'), [
  [60, 64, 67],
  [65, 69, 72],
  [67, 71, 74],
])
assert.deepEqual(progressionMidi(60, 'I-IV-V').slice(0, 3), [60, 64, 67])

const sampleRate = 48000
for (const hz of [82.41, 110, 196, 329.63, 440, 659.25]) {
  const samples = renderPluckedString(sampleRate, hz, 0.7)
  const estimated = estimateFrequency(samples, sampleRate)
  const cents = 1200 * Math.log2(estimated / hz)
  assert.ok(Math.abs(cents) < 8, `${hz} Hz plucked at ${estimated.toFixed(2)} Hz (${cents.toFixed(1)} cents)`)
}

console.log('Playback register checks passed')
