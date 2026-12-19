import assert from 'node:assert/strict'
import { chordTones, qualityById } from '../../../theory/harmony.ts'
import { buildVoicings, commonToneNames, nearestVoicing, voiceDistance, voicingInversionLabel } from '../theory.ts'

const cmaj7 = chordTones('C', qualityById('major7'))
assert.deepEqual(cmaj7.map((tone) => tone.name), ['C', 'E', 'G', 'B'])

const shells = buildVoicings('C', 'major7', 'shell', '5432')
assert.ok(shells.length > 0, 'Cmaj7 shells exist')
assert.ok(shells[0].notes.every((note) => ['1', '3', '7'].includes(note.degreeLabel)), 'shell keeps root, third, and seventh')

const close = buildVoicings('C', 'dominant9', 'close', '4321')
assert.ok(close.length > 0, 'C9 close voicings exist')
assert.ok(close[0].notes.some((note) => note.degreeLabel === '9'), 'ninth is present')

const closeCmaj7 = buildVoicings('C', 'major7', 'close', '5432')
assert.ok(closeCmaj7.length > 0, 'Cmaj7 close voicings exist')
assert.ok(closeCmaj7.every((voicing) => {
  const ordered = [...voicing.notes].sort((a, b) => a.midi - b.midi)
  return (ordered[3]?.midi ?? 0) - (ordered[0]?.midi ?? 0) <= 12
}), 'close voicings stay within an octave')

const drop2 = buildVoicings('G', 'dominant7', 'drop2', '6432')
assert.ok(drop2.length > 0, 'G7 drop 2 voicings exist')
assert.ok(drop2.every((voicing) => {
  const ordered = [...voicing.notes].sort((a, b) => a.midi - b.midi)
  const raised = [ordered[1].midi, ordered[2].midi, ordered[3].midi, ordered[0].midi + 12].sort((a, b) => a - b)
  return ordered[3].midi - ordered[0].midi > 12 && raised[3] - raised[0] <= 12 && raised[2] === ordered[0].midi + 12
}), 'drop 2 raises the bass into the second voice from the top')

const drop3 = buildVoicings('G', 'dominant7', 'drop3', '5321')
assert.ok(drop3.length > 0, 'G7 drop 3 voicings exist')
assert.ok(drop3.every((voicing) => {
  const ordered = [...voicing.notes].sort((a, b) => a.midi - b.midi)
  const raised = [ordered[1].midi, ordered[2].midi, ordered[3].midi, ordered[0].midi + 12].sort((a, b) => a - b)
  return ordered[3].midi - ordered[0].midi > 12 && raised[3] - raised[0] <= 12 && raised[1] === ordered[0].midi + 12
}), 'drop 3 raises the bass into the third voice from the top')

const nextDrop2 = buildVoicings('F', 'major7', 'drop2', '6432')
assert.ok(nextDrop2.length > 0, 'Fmaj7 drop 2 voicings exist')

const dominant11 = buildVoicings('C', 'dominant11', 'drop3', '5321')
assert.ok(dominant11.length > 0, 'C11 drop 3 voicings exist')
assert.ok(dominant11.every((voicing) => voicing.notes.every((note) => note.name !== 'E')), 'practical C11 omits the major third')
assert.ok(dominant11.every((voicing) => voicing.notes.some((note) => note.degreeLabel === '11')), 'C11 keeps the eleventh')
const seventhBass = dominant11.find((voicing) => [...voicing.notes].sort((a, b) => a.midi - b.midi)[0]?.degreeLabel === '♭7')
assert.ok(seventhBass, 'C11 can place the seventh in the bass')
assert.equal(seventhBass.inversion, 3)
assert.equal(voicingInversionLabel('♭7'), '3rd inversion')
assert.equal(voicingInversionLabel('5'), '2nd inversion')
assert.equal(voicingInversionLabel('1'), 'root position')

const from = buildVoicings('C', 'major7', 'close', '5432')[0]
const targets = buildVoicings('F', 'major7', 'close', '5432')
const nearest = nearestVoicing(from, targets)
assert.ok(from && nearest)
assert.ok(voiceDistance(from, nearest) <= Math.min(...targets.map((item) => voiceDistance(from, item))))
assert.ok(commonToneNames(from, nearest).every((name) => /^[A-G]/.test(name)), 'common tones are spelled')

console.log('Voicing checks passed')
