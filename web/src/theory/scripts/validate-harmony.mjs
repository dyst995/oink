import assert from 'node:assert/strict'
import { borrowedChords, circleOfFifths, closelyRelatedKeys, compatibleChords, diatonicChords, pivotChord, romanForChord } from '../harmony.ts'
import { parseFormula, parseKey } from '../formula.ts'

const circle = circleOfFifths()
assert.equal(circle[0]?.key, 'C')
assert.equal(circle[0]?.relativeMinor, 'A', 'C relative minor is A')
assert.equal(circle[1]?.key, 'G')
assert.equal(circle[1]?.relativeMinor, 'E', 'G relative minor is E')
assert.equal(circle.find((item) => item.key === 'F')?.relativeMinor, 'D')
assert.equal(circle.find((item) => item.key === 'F♯')?.relativeMinor, 'D♯')

const related = closelyRelatedKeys('C')
assert.deepEqual(related.map((item) => item.key), ['G', 'F', 'A'])

const borrowed = borrowedChords('C')
assert.deepEqual(borrowed.map((item) => item.name), ['Fm', 'B♭', 'A♭'])

const pivot = pivotChord('C', 'G', 'I')
assert.equal(pivot?.to, 'IV')
assert.equal(diatonicChords('C')[5]?.roman, 'vi')
assert.equal(diatonicChords('C', true)[6]?.roman, 'viiø7')
assert.deepEqual(diatonicChords('C', true)[6]?.tones.map((tone) => tone.name), ['B', 'D', 'F', 'A'])
assert.equal(romanForChord('C', 'G', 'major'), 'V')
assert.equal(romanForChord('C', 'G', 'minor'), null)
assert.equal(romanForChord('C', 'G', 'dominant7'), 'V7')
assert.equal(romanForChord('C', 'B', 'halfDiminished7'), 'viiø7')

const dorian = parseFormula('1 2 b3 4 5 6 b7', parseKey('C')).tones
assert.deepEqual(
  compatibleChords(dorian, 'C').map((chord) => `${chord.roman} ${chord.root}`),
  ['i C', 'ii D', '♭III E♭', 'IV F', 'v G', 'vi° A', '♭VII B♭'],
)

console.log('Harmony checks passed')
