import assert from 'node:assert/strict'
import { toMusicXml } from '../storage.ts'

const xml = toMusicXml({ title: 'Sketch', notes: [{ midi: 60, beats: 1 }, { midi: 64, beats: 1 }] })
assert.match(xml, /<step>C<\/step><octave>4<\/octave>/)
assert.match(xml, /<step>E<\/step><octave>4<\/octave>/)
console.log('Composition checks passed')
