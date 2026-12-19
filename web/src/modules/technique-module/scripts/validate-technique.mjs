import assert from 'node:assert/strict'
import { EXERCISE_CATALOG } from '../../../practice/exercise.ts'
import { TECHNIQUE_DRILLS } from '../theory.ts'
import { loadTechniqueStore } from '../storage.ts'

assert.equal(TECHNIQUE_DRILLS.length, 5)
assert.ok(TECHNIQUE_DRILLS.some((drill) => drill.id === 'bends'))
assert.equal(EXERCISE_CATALOG.find((item) => item.id === 'technique-alternate')?.route, '/technique')
assert.deepEqual(loadTechniqueStore().logs, [])
console.log('Technique checks passed')
