import assert from 'node:assert/strict'
import { parseFormula, parseKey } from '../../../theory/formula.ts'
import { IMPROV_PROGRESSIONS, improvChord, improvScaleFormula, improvScaleRoot } from '../theory.ts'

const twoFive = IMPROV_PROGRESSIONS.find((item) => item.id === 'ii-V-I')
assert.deepEqual(twoFive?.degrees, [2, 5, 1])
assert.equal(improvChord('C', 'ii-V-I', 0).root, 'D')
assert.equal(improvChord('C', 'ii-V-I', 0).quality.id, 'minor7')
assert.equal(improvChord('C', 'I-IV-V', 0).quality.id, 'major')
assert.equal(improvScaleFormula('dorian'), '1 2 b3 4 5 6 b7')
const dm = improvChord('C', 'ii-V-I', 0)
assert.equal(improvScaleRoot('dorian', 'C', dm), 'D')
assert.deepEqual(parseFormula(improvScaleFormula('dorian'), parseKey('D')).tones.map((tone) => tone.name), ['D', 'E', 'F', 'G', 'A', 'B', 'C'])
assert.equal(improvScaleRoot('major', 'C', dm), 'C')
console.log('Improvisation checks passed')
