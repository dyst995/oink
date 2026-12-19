import assert from 'node:assert/strict'
import { backingDegree, BACKING_FORMS } from '../theory.ts'

assert.equal(BACKING_FORMS.find((form) => form.id === 'blues')?.degrees.length, 12)
assert.equal(backingDegree('blues', 0), 1)
assert.equal(backingDegree('blues', 4), 4)
assert.equal(backingDegree('blues', 8), 5)
assert.equal(backingDegree('ii-V-I', 1), 5)
console.log('Backing track checks passed')
