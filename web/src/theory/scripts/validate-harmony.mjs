import assert from 'node:assert/strict'
import { borrowedChords, circleOfFifths, closelyRelatedKeys, diatonicChords, pivotChord } from '../harmony.ts'

const circle = circleOfFifths()
assert.equal(circle[0]?.key, 'C')
assert.equal(circle[0]?.relativeMinor, 'A', 'C relative minor is A')
assert.equal(circle[1]?.key, 'G')
assert.equal(circle[1]?.relativeMinor, 'E', 'G relative minor is E')
assert.equal(circle.find((item) => item.key === 'F')?.relativeMinor, 'D')

const related = closelyRelatedKeys('C')
assert.deepEqual(related.map((item) => item.key), ['G', 'F', 'A'])

const borrowed = borrowedChords('C')
assert.deepEqual(borrowed.map((item) => item.name), ['Fm', 'B♭', 'A♭'])

const pivot = pivotChord('C', 'G', 'I')
assert.equal(pivot?.to, 'IV')
assert.equal(diatonicChords('C')[5]?.roman, 'vi')

console.log('Harmony checks passed')
