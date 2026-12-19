import assert from 'node:assert/strict'
import { EXERCISE_CATALOG, exerciseById } from '../exercise.ts'
import { launchRoute } from '../launch.ts'
import { emptyPracticeStore, normalizePracticeStore } from '../storage.ts'

assert.ok(EXERCISE_CATALOG.length >= 6)
assert.equal(exerciseById('ear-intervals')?.route, '/ear')
const empty = emptyPracticeStore()
assert.ok(empty.routines.length >= 3)
const recovered = normalizePracticeStore({ routines: 'nope', history: [{ routineId: 1 }] })
assert.ok(recovered.routines.length >= 3)
assert.equal(recovered.history.length, 0)
const launched = launchRoute(empty.routines[1].items[1])
assert.match(launched, /\/ear\?/)
assert.match(launched, /skill=interval/)
console.log('Practice checks passed')
