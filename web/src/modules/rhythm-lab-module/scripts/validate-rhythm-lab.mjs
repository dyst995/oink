import assert from 'node:assert/strict'
import { beatsPerBar, signatureError } from '../../rhythm-module/theory/duration.ts'
import { meterReading, ODD_METERS, READING_NOTES } from '../theory.ts'

assert.equal(signatureError(ODD_METERS['5/4'].signature), null)
assert.equal(beatsPerBar(ODD_METERS['5/4'].signature), 5)
assert.equal(signatureError(ODD_METERS['7/8'].signature), null)
assert.equal(beatsPerBar(ODD_METERS['7/8'].signature), 7)
assert.match(meterReading('7/8'), /2\+2\+3/)
assert.equal(READING_NOTES.reduce((sum, note) => sum + note.ticks, 0), 960)
assert.equal(READING_NOTES.filter((note) => note.rest).length, 1)
console.log('Rhythm laboratory checks passed')
