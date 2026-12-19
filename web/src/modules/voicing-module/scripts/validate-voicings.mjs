import assert from 'node:assert/strict'
import { chordTones, qualityById } from '../../../theory/harmony.ts'
import { buildVoicings, commonToneNames, nearestVoicing, voiceDistance } from '../theory.ts'

const cmaj7 = chordTones('C', qualityById('major7'))
assert.deepEqual(cmaj7.map((tone) => tone.name), ['C', 'E', 'G', 'B'])

const shells = buildVoicings('C', 'major7', 'shell', '5432')
assert.ok(shells.length > 0, 'Cmaj7 shells exist')
assert.ok(shells[0].notes.every((note) => ['1', '3', '7'].includes(note.degreeLabel)), 'shell keeps root, third, and seventh')

const close = buildVoicings('C', 'dominant9', 'close', '4321')
assert.ok(close.length > 0, 'C9 close voicings exist')
assert.ok(close[0].notes.some((note) => note.degreeLabel === '9'), 'ninth is present')

const drop2 = buildVoicings('G', 'dominant7', 'drop2', '6432')
assert.ok(drop2.length > 0, 'G7 drop 2 voicings exist')

const drop3 = buildVoicings('G', 'dominant7', 'drop3', '5321')
assert.ok(drop3.length > 0, 'G7 drop 3 voicings exist')

const nextDrop2 = buildVoicings('F', 'major7', 'drop2', '6432')
assert.ok(nextDrop2.length > 0, 'Fmaj7 drop 2 voicings exist')

const from = buildVoicings('C', 'major7', 'close', '5432')[0]
const targets = buildVoicings('F', 'major7', 'close', '5432')
const nearest = nearestVoicing(from, targets)
assert.ok(from && nearest)
assert.ok(voiceDistance(from, nearest) <= Math.min(...targets.map((item) => voiceDistance(from, item))))
assert.ok(commonToneNames(from, nearest).every((name) => /^[A-G]/.test(name)), 'common tones are spelled')

console.log('Voicing checks passed')
