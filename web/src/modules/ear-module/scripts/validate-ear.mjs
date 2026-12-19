import assert from 'node:assert/strict'
import {
  centsBetween,
  classifyCents,
  DEFAULT_A4,
  describeFrequency,
  detuneFrequency,
  frequencyFromMidi,
  GUITAR_OPEN,
  midiFromFrequency,
  noteName,
  openFrequency,
  parseScientific,
  adaptLevel,
  stepLevel,
} from '../theory/pitch.ts'
import { chordNotes, guitarFrequency, inTuneGuitar, pairMatches, stringsOutOfTune, TUNING_PAIRS } from '../theory/guitar.ts'
import {
  beatFrequency,
  createRandom,
  detuneGuitar,
  deviationCents,
  levelBounds,
  makeBeatComparison,
  makeHigherLower,
  makeSameDifferent,
  makeSharpFlat,
  matchingResult,
} from '../theory/exercises.ts'
import { median, summarize } from '../theory/stats.ts'
import { detectPitch, rmsLevel, synthesize } from '../audio/detect.ts'
import { normalizeStore } from '../storage.ts'
import { chordMidi, intervalIdFromSemitones, intervalSemitones, makeChordQuestion, makeDictationQuestion, makeIntervalQuestion, makeProgressionQuestion, progressionChords, progressionMidi, scaleMidi } from '../theory/harmonyDrills.ts'

let checks = 0
function check(name, fn) {
  fn()
  checks += 1
  console.log(`ok ${name}`)
}

check('midi and frequency formulas', () => {
  assert.equal(parseScientific('A4'), 69)
  assert.equal(parseScientific('E2'), 40)
  assert.equal(parseScientific('E4'), 64)
  assert.equal(noteName(69), 'A4')
  assert.ok(Math.abs(frequencyFromMidi(69) - 440) < 1e-9)
  assert.ok(Math.abs(frequencyFromMidi(45) - 110) < 1e-9)
  const expected = {
    40: 82.4069,
    45: 110,
    50: 146.8324,
    55: 195.9977,
    59: 246.9417,
    64: 329.6276,
  }
  for (const string of GUITAR_OPEN) {
    const frequency = openFrequency(string.number, DEFAULT_A4)
    assert.ok(Math.abs(frequency - expected[string.midi]) < 0.001, `${string.number} ${frequency}`)
    assert.ok(Math.abs(midiFromFrequency(frequency) - string.midi) < 1e-6)
  }
})

check('cents convert in both directions', () => {
  const shifted = detuneFrequency(110, 25)
  assert.ok(Math.abs(centsBetween(shifted, 110) - 25) < 1e-6)
  assert.ok(Math.abs(centsBetween(detuneFrequency(329.6276, -40), 329.6276) + 40) < 1e-4)
  assert.equal(classifyCents(0, 5), 'in-tune')
  assert.equal(classifyCents(4.9, 5), 'in-tune')
  assert.equal(classifyCents(5.1, 5), 'sharp')
  assert.equal(classifyCents(-5.1, 5), 'flat')
  assert.equal(classifyCents(0, 0), 'in-tune')
})

check('reference pitch moves every guitar string', () => {
  const at442 = openFrequency(5, 442)
  assert.ok(Math.abs(at442 - 110.5) < 1e-6)
  assert.ok(openFrequency(1, 432) < openFrequency(1, 440))
})

check('nearest note reports the cent offset', () => {
  const described = describeFrequency(detuneFrequency(440, 12))
  assert.equal(described.name, 'A4')
  assert.ok(Math.abs(described.cents - 12) < 1e-6)
})

check('sharp and flat questions stay classifiable', () => {
  const random = createRandom(7)
  for (let index = 0; index < 40; index += 1) {
    const question = makeSharpFlat(random, 40, 64, 15, 25, 5, 440)
    assert.equal(question.answer, classifyCents(question.cents, 5))
    if (question.answer === 'in-tune') assert.ok(Math.abs(question.cents) <= 5)
    else assert.ok(Math.abs(question.cents) > 5)
  }
})

check('same and different is not a fixed pattern', () => {
  const random = createRandom(11)
  let same = 0
  for (let index = 0; index < 200; index += 1) {
    const question = makeSameDifferent(random, 48, 72, 20, 40, 440, false)
    if (question.answer === 'same') {
      same += 1
      assert.equal(question.cents, 0)
    } else assert.notEqual(question.cents, 0)
  }
  assert.ok(same > 70 && same < 130, String(same))
})

check('higher or lower always moves', () => {
  const random = createRandom(3)
  let higher = 0
  for (let index = 0; index < 30; index += 1) {
    const question = makeHigherLower(random, 40, 64, 50, 100, 440)
    assert.ok(Math.abs(question.cents) >= 50)
    assert.equal(question.answer, question.cents > 0 ? 'higher' : 'lower')
    if (question.answer === 'higher') higher += 1
  }
  assert.ok(higher > 5 && higher < 25)
})

check('beat rate is the frequency difference and the faster pair is unambiguous', () => {
  assert.equal(beatFrequency(443, 440), 3)
  const compared = makeBeatComparison(createRandom(5), 220)
  assert.ok(compared.faster.beats > compared.slower.beats + 3)
  assert.ok(Math.abs(compared.faster.beats - beatFrequency(compared.faster.low, compared.faster.high)) < 1e-9)
})

check('matching score and tolerance', () => {
  const hit = matchingResult(18, -16, 5)
  assert.ok(Math.abs(hit.finalCents - 2) < 1e-9)
  assert.equal(hit.inTune, true)
  assert.ok(hit.improvement > 0)
  const miss = matchingResult(-12, 0, 5)
  assert.equal(miss.inTune, false)
  assert.equal(miss.improvement, 0)
})

check('adaptive difficulty waits for eight answers', () => {
  assert.equal(adaptLevel('easy', [true], true), 'easy')
  assert.equal(adaptLevel('easy', [true, true, true, true, true, true, true], true), 'easy')
  assert.equal(adaptLevel('easy', Array(8).fill(true), true), 'intermediate')
  assert.equal(adaptLevel('easy', Array(8).fill(false), true), 'beginner')
  assert.equal(adaptLevel('easy', Array(8).fill(true), false), 'easy')
  assert.equal(stepLevel('precision', 1), 'precision')
  assert.equal(stepLevel('beginner', -1), 'beginner')
})

check('a detuned string shifts its fretted notes by the same amount', () => {
  const guitar = inTuneGuitar()
  for (const pair of TUNING_PAIRS) {
    assert.ok(Math.abs(pairMatches(guitar, pair, 440)) < 0.01, pair.label)
  }
  guitar.cents[6] = 15
  const fretted = guitarFrequency(guitar, 6, 5, 440)
  const perfectA = openFrequency(5, 440)
  assert.ok(Math.abs(centsBetween(fretted, perfectA) - 15) < 0.01)
  guitar.cents[5] = 15
  assert.ok(Math.abs(pairMatches(guitar, TUNING_PAIRS[0], 440)) < 0.01)
  const chord = chordNotes(guitar, 'E', 440)
  const low = chord.find((note) => note.string === 6)
  assert.ok(low)
  assert.ok(Math.abs(centsBetween(low.frequency, openFrequency(6, 440)) - 15) < 0.01)
})

check('detune modes keep low E correct when asked', () => {
  const guitar = detuneGuitar(createRandom(19), 'from-low-e', 20, 30)
  assert.equal(guitar.cents[6], 0)
  assert.ok(stringsOutOfTune(guitar, 5).length >= 1)
  const one = detuneGuitar(createRandom(2), 'one', 10, 20)
  assert.equal(stringsOutOfTune(one, 0).length, 1)
})

check('custom bounds and signed deviations', () => {
  assert.deepEqual(levelBounds('precision', 3, 9, false), { min: 1, max: 5 })
  assert.deepEqual(levelBounds('beginner', 12, 18, true), { min: 12, max: 18 })
  const random = createRandom(1)
  for (let index = 0; index < 20; index += 1) {
    const cents = deviationCents(random, 10, 15)
    assert.ok(Math.abs(cents) >= 10 && Math.abs(cents) <= 15)
  }
})

check('statistics ignore a single close success', () => {
  const trials = [{ at: '2026-12-07T00:00:00.000Z', skill: 'sharp-flat', correct: true, cents: 2, direction: 'sharp' }]
  const stats = summarize(trials, 'precision')
  assert.equal(stats.mastered, false)
  assert.equal(stats.smallestReliable, null)
  const enough = Array.from({ length: 12 }, (_, index) => ({
    at: '2026-12-07T00:00:00.000Z',
    skill: 'sharp-flat',
    correct: index !== 11,
    cents: 4,
    direction: index % 2 ? 'sharp' : 'flat',
    finalError: index + 1,
  }))
  const mastered = summarize(enough, 'precision')
  assert.equal(mastered.mastered, true)
  assert.equal(mastered.smallestReliable, 5)
  assert.equal(median([4, 1, 9, 2]), 3)
  assert.ok(mastered.sharpAccuracy != null && mastered.flatAccuracy != null)
})

check('progress storage clamps bad values and keeps trials', () => {
  const store = normalizeStore({
    settings: { a4: 20, level: 'nope', volume: 4, tolerance: -3, strings: [0, 2, 9] },
    trials: [{ at: '2026-12-07', skill: 'match', correct: true, cents: 12, finalError: 3 }, { skill: 'nope' }],
    streak: { match: [true, false, 'x'] },
  })
  assert.equal(store.settings.a4, 415)
  assert.equal(store.settings.level, 'beginner')
  assert.equal(store.settings.volume, 1)
  assert.equal(store.settings.tolerance, 0)
  assert.deepEqual(store.settings.strings, [2])
  assert.equal(store.trials.length, 1)
  assert.deepEqual(store.streak.match, [true, false])
  assert.deepEqual(store.levels, {})
})

check('pitch detection on guitar tones, harmonics, and noise', () => {
  const rate = 44100
  for (const string of GUITAR_OPEN) {
    const frequency = openFrequency(string.number)
    const pure = synthesize(frequency, rate, 0.2, [1], 0, 4)
    const pureHit = detectPitch(pure, rate)
    assert.ok(pureHit.frequency, `missing ${string.number}`)
    assert.ok(Math.abs(centsBetween(pureHit.frequency, frequency)) < 8, `pure ${string.number} ${pureHit.frequency}`)
    const rich = synthesize(frequency, rate, 0.25, [1, 0.55, 0.3, 0.15], 0.04, 9)
    const richHit = detectPitch(rich, rate)
    assert.ok(richHit.frequency)
    assert.ok(Math.abs(centsBetween(richHit.frequency, frequency)) < 15, `rich ${string.number} ${richHit.frequency}`)
    assert.ok(rmsLevel(rich) > 0.01)
  }
  const quiet = new Float32Array(2048)
  assert.equal(detectPitch(quiet, rate).frequency, null)
})

check('interval and chord answer keys', () => {
  assert.equal(intervalSemitones('M3'), 4)
  assert.equal(intervalIdFromSemitones(4), 'M3')
  assert.equal(intervalIdFromSemitones(7), 'P5')
  assert.deepEqual(chordMidi(60, 'major'), [60, 64, 67])
  assert.deepEqual(chordMidi(60, 'minor7'), [60, 63, 67, 70])
  assert.deepEqual(scaleMidi(60, 'dorian').slice(0, 3), [60, 62, 63])
  assert.deepEqual(progressionMidi(60, 'I-IV-V').slice(0, 3), [60, 64, 67])
  assert.deepEqual(progressionChords(60, 'I-IV-V')[1], [65, 69, 72])
  assert.equal(makeProgressionQuestion(() => 0, 60).chords?.length, 3)
  const interval = makeIntervalQuestion(() => 0, 60)
  assert.equal(interval.midi[1] - interval.midi[0], intervalSemitones(interval.answer))
  const chord = makeChordQuestion(() => 0, 60, false)
  assert.equal(chord.answer, 'major')
})

check('dictation uses major-scale degrees', () => {
  const question = makeDictationQuestion(() => 0, 60, 4)
  const degrees = question.answer.split('-').map(Number)
  const major = [0, 2, 4, 5, 7, 9, 11, 12]
  assert.equal(degrees.length, 4)
  assert.ok(degrees.every((degree) => degree >= 1 && degree <= 8))
  assert.deepEqual(question.midi, degrees.map((degree) => 60 + (major[degree - 1] ?? 0)))
})

console.log(`Ear checks passed (${checks})`)
