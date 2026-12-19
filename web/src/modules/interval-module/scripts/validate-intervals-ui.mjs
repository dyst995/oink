import assert from 'node:assert/strict'
import { INTERVAL_CHOICES, intervalHits, intervalSemitones, intervalTones, sameStringPairs } from '../../../theory/intervals.ts'

const tones = intervalTones('C', '1 3')
assert.deepEqual(tones.map((tone) => tone.name), ['C', 'E'])
const pairs = sameStringPairs(intervalHits(tones), intervalSemitones(tones))
assert.ok(pairs.some((pair) => pair.from.stringNumber === 5 && pair.from.fret === 3 && pair.to.fret === 7))
assert.ok(pairs.every((pair) => pair.to.midi - pair.from.midi === 4))
assert.equal(INTERVAL_CHOICES.find((item) => item.id === 'P5')?.label, 'Perfect 5th')
assert.deepEqual(intervalTones('C', '1 8').map((tone) => tone.degreeLabel), ['1', '8'])
console.log('Interval explorer checks passed')
