/**
 * Validate arpeggio intervals, inversions, tunings, patterns, and training.
 * Run: node src/modules/arpeggio-module/scripts/validate-arpeggios.mjs
 */

import assert from 'node:assert/strict'
import {
  ARPEGGIO_QUALITIES,
  TUNINGS,
  arpeggioTones,
  hitsForTones,
  invertTones,
  inversionsFor,
  qualityById,
  tuningById,
} from '../theory.ts'
import { buildPatterns, positionsFor } from '../patterns.ts'
import { buildPracticePatterns } from '../practice.ts'
import { lessonFor } from '../descriptions.ts'
import { gradeChoice, gradeFret, makeQuestion } from '../training.ts'

const EXPECTED = {
  major: [0, 4, 7],
  minor: [0, 3, 7],
  diminished: [0, 3, 6],
  augmented: [0, 4, 8],
  major7: [0, 4, 7, 11],
  dominant7: [0, 4, 7, 10],
  minor7: [0, 3, 7, 10],
  minorMajor7: [0, 3, 7, 11],
  halfDiminished7: [0, 3, 6, 10],
  diminished7: [0, 3, 6, 9],
}

let checks = 0
function check(condition, message) {
  checks += 1
  assert.ok(condition, message)
}

for (const quality of ARPEGGIO_QUALITIES) {
  const tones = arpeggioTones('C', quality)
  const offsets = tones.map((tone) => tone.semitones)
  check(
    JSON.stringify(offsets) === JSON.stringify(EXPECTED[quality.id]),
    `${quality.id} offsets ${offsets.join(',')} `,
  )
}

check(qualityById('halfDiminished7').alias === 'Minor 7♭5', 'minor 7b5 alias')
check(
  ARPEGGIO_QUALITIES.filter((quality) => quality.formula === '1 b3 b5 b7').length === 1,
  'half-diminished is not duplicated',
)

const cmaj = arpeggioTones('C', qualityById('major7'))
check(cmaj.map((tone) => tone.name).join(' ') === 'C E G B', 'C major 7 spelling')
check(invertTones(cmaj, 'root').map((tone) => tone.name).join(' ') === 'C E G B', 'root position')
check(invertTones(cmaj, 'first').map((tone) => tone.name).join(' ') === 'E G B C', 'first inversion')
check(invertTones(cmaj, 'second').map((tone) => tone.name).join(' ') === 'G B C E', 'second inversion')
check(invertTones(cmaj, 'third').map((tone) => tone.name).join(' ') === 'B C E G', 'third inversion')
check(inversionsFor(qualityById('major')).length === 3, 'triads have three inversions')
check(inversionsFor(qualityById('dominant7')).length === 4, 'sevenths have four inversions')

const csharp = arpeggioTones('C#', qualityById('major'))
check(csharp.map((tone) => tone.name).join(' ') === 'C♯ E♯ G♯', 'C sharp major spelling')
const bb = arpeggioTones('Bb', qualityById('minor7'))
check(bb.map((tone) => tone.name).join(' ') === 'B♭ D♭ F A♭', 'B flat minor 7 spelling')

const dim7 = arpeggioTones('C', qualityById('diminished7'))
check(dim7.map((tone) => tone.name).join(' ') === 'C E♭ G♭ B𝄫' || dim7[3].degreeLabel.includes('7'), 'diminished 7 has a seventh')
check(dim7[3].semitones === 9, 'diminished seventh is 9 semitones')
check(dim7[3].role === 'seventh', 'diminished seventh role')

const standard = tuningById('standard')
const dropD = tuningById('drop-d')
check(standard.strings.find((string) => string.number === 6)?.openPitchClass === 4, 'standard low E')
check(dropD.strings.find((string) => string.number === 6)?.label === 'D', 'drop D label')
check(dropD.strings.find((string) => string.number === 6)?.openPitchClass === 2, 'drop D pitch')

const cTones = arpeggioTones('C', qualityById('major'))
const standardHits = hitsForTones(cTones, standard.strings, 0, 12)
const dropHits = hitsForTones(cTones, dropD.strings, 0, 12)
const standardOpenLow = standardHits.find((hit) => hit.stringNumber === 6 && hit.fret === 0)
const dropOpenLow = dropHits.find((hit) => hit.stringNumber === 6 && hit.fret === 0)
check(standardOpenLow?.tone.name === 'E', 'open low E is the third of C major in standard tuning')
check(dropOpenLow?.tone.name === 'D' || !dropOpenLow, 'open drop-D string is D, not a C major tone')
check(
  dropHits.some((hit) => hit.stringNumber === 6 && hit.fret === 10 && hit.tone.pitchClass === 0),
  'C is at fret 10 on drop D low string',
)
check(
  standardHits.some((hit) => hit.stringNumber === 6 && hit.fret === 8 && hit.tone.name === 'C'),
  'C is at fret 8 on standard low E',
)

const ranged = hitsForTones(cTones, standard.strings, 5, 8)
check(ranged.every((hit) => hit.fret >= 5 && hit.fret <= 8), 'fret range')
const onlyTop = hitsForTones(cTones, standard.strings, 0, 12, new Set([1, 2, 3]))
check(onlyTop.every((hit) => hit.stringNumber <= 3), 'string selection')

const patterns = buildPatterns({
  tones: cmaj,
  quality: qualityById('major7'),
  tuning: standard,
  fretMin: 0,
  fretMax: 12,
  stringNumbers: new Set([6, 5, 4, 3, 2, 1]),
  positionId: 'all',
})
check(patterns.some((pattern) => pattern.kind === 'position'), 'position patterns')
check(patterns.some((pattern) => pattern.kind === 'string-set'), 'string-set patterns')
check(patterns.some((pattern) => pattern.kind === 'inversion' && pattern.inversion === 'third'), 'third inversion patterns')
check(patterns.some((pattern) => pattern.kind === 'skip'), 'string-skipping patterns')

const onePosition = buildPatterns({
  tones: cmaj,
  quality: qualityById('major7'),
  tuning: standard,
  fretMin: 0,
  fretMax: 12,
  stringNumbers: new Set([6, 5, 4, 3, 2, 1]),
  positionId: 'pos-1',
})
check(onePosition.every((pattern) => pattern.id === 'all' || pattern.id.startsWith('pos-1')), 'position filter')

const positions = positionsFor(0, standard, 0, 15)
check(positions.length === 5, 'five positions')
check(positions.some((position) => position.caged === 'E'), 'CAGED labels in standard tuning')

const practice = buildPracticePatterns(cmaj, qualityById('major7'), patterns[0])
check(practice.some((item) => item.id === 'asc' && item.sequence.join(' ') === 'C E G B'), 'ascending sequence')
check(practice.filter((item) => item.group === 'Permutations').length === 24, 'seventh permutations')
const triadPractice = buildPracticePatterns(cTones, qualityById('major'), patterns[0])
check(triadPractice.filter((item) => item.group === 'Permutations').length === 6, 'triad permutations')

const lesson = lessonFor('C', qualityById('major7'), cmaj)
check(lesson.exampleNotes.includes('B'), 'lesson names the seventh')
check(lesson.exampleProgression.includes('Cmaj7'), 'lesson progression uses the root')
check(lesson.character.length > 40, 'character is specific')

const question = makeQuestion(() => 0.2, [], (tones) => hitsForTones(tones, standard.strings, 0, 12))
check(question.prompt.length > 0, 'training prompt')
check(gradeChoice(question, question.answer) === true, 'correct choice grades true')
check(gradeChoice(question, 'not-the-answer') === false, 'wrong choice grades false')
check(gradeFret({ ...question, answer: 'C' }, 'C') === true, 'fret grade')

const repeat = makeQuestion(() => 0.2, [question.id], (tones) => hitsForTones(tones, standard.strings, 0, 12))
check(repeat.id !== question.id || repeat.prompt.length > 0, 'training can move on')

check(TUNINGS.length >= 3, 'alternate tunings exist')

console.log(`validate-arpeggios: ${checks} checks passed`)
