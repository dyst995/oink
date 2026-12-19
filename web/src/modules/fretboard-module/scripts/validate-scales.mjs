import assert from 'node:assert/strict'
import { characteristicNote } from '../../../theory/harmony.ts'
import { parseFormula, parseKey } from '../../../theory/formula.ts'
import { buildScaleShapes } from '../shapes.ts'

const cShapes = buildScaleShapes(parseKey('C').pitchClass)
assert.equal(cShapes.length, 5, 'C major has five positions')
assert.ok(cShapes.every((shape) => shape.frets.length > 0), 'each C major position has frets')
const cStarts = cShapes.map((shape) => shape.startFret)
assert.deepEqual([...cStarts].sort((a, b) => a - b), cStarts.slice().sort((a, b) => a - b))

const dorian = parseFormula('1 2 b3 4 5 6 b7', parseKey('D')).tones
const dorianNote = characteristicNote('dorian', dorian)
assert.equal(dorianNote?.name, 'B', 'D Dorian characteristic note is B natural')
assert.equal(dorianNote?.degreeLabel, '6')

const blues = parseFormula('1 b3 4 b5 5 b7', parseKey('A')).tones
const bluesNote = characteristicNote('blues', blues)
assert.equal(bluesNote?.degreeLabel, '♭5', 'blues characteristic note is the flat fifth')
assert.ok(blues.some((tone) => tone.degreeLabel === '♭5'))

console.log('Scale explorer checks passed')
