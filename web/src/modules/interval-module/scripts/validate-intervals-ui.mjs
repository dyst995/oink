import assert from 'node:assert/strict'
import { INTERVAL_CHOICES, intervalTones, sameStringPairs, intervalHits } from '../../../theory/intervals.ts'

const tones = intervalTones('C', '1 3')
assert.deepEqual(tones.map((tone) => tone.name), ['C', 'E'])
assert.ok(sameStringPairs(intervalHits(tones)).some((pair) => pair.from.stringNumber === 5 && pair.from.fret === 3 && pair.to.fret === 7))
assert.equal(INTERVAL_CHOICES.find((item) => item.id === 'P5')?.label, 'Perfect 5th')
console.log('Interval explorer checks passed')
