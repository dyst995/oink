import assert from 'node:assert/strict'
import { makeMelody, melodyMatches } from '../theory.ts'

const melody = makeMelody(4, 1)
assert.equal(melody.length, 4)
assert.ok(melody.every((note) => note.midi >= 60 && note.midi <= 72 && note.beats === 1))
assert.equal(melodyMatches(melody.map((note) => note.midi), melody), true)
assert.equal(melodyMatches([60, 62], melody), false)
const longer = makeMelody(5, 1)
assert.equal(longer.length, 5)
assert.ok(longer.some((note) => note.beats === 0.5))
console.log('Transcription checks passed')
