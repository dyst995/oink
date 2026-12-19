import assert from 'node:assert/strict'
import { MUSICIANSHIP_CHALLENGES } from '../theory.ts'
import { normalizeMusicianshipStore } from '../storage.ts'

assert.ok(MUSICIANSHIP_CHALLENGES.length >= 7)
assert.equal(MUSICIANSHIP_CHALLENGES.find((item) => item.id === 'ii-V-I')?.to, '/improv')
assert.equal(MUSICIANSHIP_CHALLENGES.find((item) => item.id === 'ear')?.to, '/transcription')
const recovered = normalizeMusicianshipStore({ done: ['ear', 2, 'motif'] })
assert.deepEqual(recovered.done, ['ear', 'motif'])
console.log('Musicianship checks passed')
