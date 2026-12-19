import assert from 'node:assert/strict'
import { backingChord, backingDegree, BACKING_FORMS } from '../theory.ts'

assert.equal(BACKING_FORMS.find((form) => form.id === 'blues')?.degrees.length, 12)
assert.equal(backingDegree('blues', 0), 1)
assert.equal(backingDegree('blues', 4), 4)
assert.equal(backingDegree('blues', 8), 5)
assert.equal(backingDegree('ii-V-I', 1), 5)
assert.deepEqual(backingChord('C', 'blues', 0).tones.map((tone) => tone.name), ['C', 'E', 'G', 'B♭'])
assert.deepEqual(backingChord('C', 'blues', 4).tones.map((tone) => tone.name), ['F', 'A', 'C', 'E♭'])
assert.equal(backingChord('C', 'blues', 0).roman, 'I7')
assert.deepEqual(backingChord('C', 'I-IV-V', 0).tones.map((tone) => tone.name), ['C', 'E', 'G'])
assert.deepEqual(backingChord('C', 'ii-V-I', 0).tones.map((tone) => tone.name), ['D', 'F', 'A', 'C'])
console.log('Backing track checks passed')
