import assert from 'node:assert/strict'
import { characteristicNote, diatonicChords } from '../harmony.ts'
import { INTERVAL_CHOICES, intervalSemitones, intervalTones, sameStringPairs, intervalHits } from '../intervals.ts'
import { describePatternQuality, parseFormula, parseKey } from '../formula.ts'

const majorThird = intervalTones('C', '1 3')
assert.deepEqual(majorThird.map((tone) => tone.name), ['C', 'E'])
const hits = intervalHits(majorThird)
const thirdPairs = sameStringPairs(hits, intervalSemitones(majorThird))
assert.ok(thirdPairs.length > 0)
assert.ok(thirdPairs.every((pair) => pair.to.midi - pair.from.midi === 4))
assert.equal(INTERVAL_CHOICES.find((item) => item.id === 'P5')?.formula, '1 5')

const octave = intervalTones('C', '1 8')
assert.deepEqual(octave.map((tone) => tone.name), ['C', 'C'])
assert.equal(octave[1]?.degreeLabel, '8')
assert.equal(octave[1]?.intervalName, 'Perfect octave')
assert.equal(octave[1]?.semitones, 12)

const dim7 = parseFormula('1 b3 b5 bb7', parseKey('C')).tones
assert.equal(dim7[3]?.name, 'B♭♭')
assert.equal(dim7[3]?.intervalName, 'Diminished seventh')
const aug = parseFormula('1 3 #5', parseKey('E')).tones
assert.equal(aug[2]?.name, 'B♯')
assert.equal(aug[2]?.intervalName, 'Augmented fifth')

assert.equal(describePatternQuality(parseFormula('1 2 3 4 5 6 7', parseKey('C')).tones), 'Major scale')
assert.equal(describePatternQuality(parseFormula('1 3 5 7', parseKey('C')).tones), 'Major seventh chord')

const cMajor = diatonicChords('C')
assert.equal(cMajor[0]?.root, 'C')
assert.equal(cMajor[4]?.roman, 'V')

const dorian = parseFormula('1 2 b3 4 5 6 b7', parseKey('D')).tones
assert.equal(characteristicNote('dorian', dorian)?.name, 'B')

console.log('Interval and harmony checks passed')
