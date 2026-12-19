import assert from 'node:assert/strict'
import { diatonicChords } from '../../../theory/harmony.ts'
import { IMPROV_PROGRESSIONS, improvScaleFormula } from '../theory.ts'

const chords = diatonicChords('C', true)
const twoFive = IMPROV_PROGRESSIONS.find((item) => item.id === 'ii-V-I')
assert.deepEqual(twoFive?.degrees, [2, 5, 1])
assert.equal(chords[(twoFive?.degrees[0] ?? 1) - 1]?.root, 'D')
assert.equal(improvScaleFormula('dorian'), '1 2 b3 4 5 6 b7')
console.log('Improvisation checks passed')
