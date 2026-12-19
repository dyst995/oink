import assert from 'node:assert/strict'
import { characteristicNote, diatonicChords } from '../harmony.ts'
import { INTERVAL_CHOICES, intervalTones, sameStringPairs, intervalHits } from '../intervals.ts'
import { parseFormula, parseKey } from '../formula.ts'

const majorThird = intervalTones('C', '1 3')
assert.deepEqual(majorThird.map((tone) => tone.name), ['C', 'E'])
const hits = intervalHits(majorThird)
assert.ok(sameStringPairs(hits).length > 0)
assert.equal(INTERVAL_CHOICES.find((item) => item.id === 'P5')?.formula, '1 5')

const cMajor = diatonicChords('C')
assert.equal(cMajor[0]?.root, 'C')
assert.equal(cMajor[4]?.roman, 'V')

const dorian = parseFormula('1 2 b3 4 5 6 b7', parseKey('D')).tones
assert.equal(characteristicNote('dorian', dorian)?.name, 'B')

console.log('Interval and harmony checks passed')
