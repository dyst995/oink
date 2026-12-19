import assert from 'node:assert/strict'
import { analyzeProgression, parseSongChord } from '../theory.ts'
import { normalizeSongStore } from '../storage.ts'

assert.deepEqual(parseSongChord('Am'), { root: 'A', quality: 'minor' })
assert.deepEqual(parseSongChord('G7'), { root: 'G', quality: 'dominant7' })
assert.deepEqual(parseSongChord('Cmaj7'), { root: 'C', quality: 'major7' })
assert.deepEqual(parseSongChord('Cdim'), { root: 'C', quality: 'diminished' })
assert.deepEqual(parseSongChord('Caug'), { root: 'C', quality: 'augmented' })
assert.deepEqual(parseSongChord('Bm7b5'), { root: 'B', quality: 'halfDiminished7' })
const analyzed = analyzeProgression('C', 'C Am Dm G')
assert.deepEqual(analyzed.map((item) => item.roman), ['I', 'vi', 'ii', 'V'])
assert.deepEqual(analyzed[0]?.chord?.tones.map((tone) => tone.name), ['C', 'E', 'G'])
assert.equal(analyzeProgression('C', 'Gm')[0]?.roman, '—')
assert.deepEqual(analyzeProgression('C', 'Cdim')[0]?.chord?.tones.map((tone) => tone.name), ['C', 'E♭', 'G♭'])
const recovered = normalizeSongStore({ songs: [{ title: 'Blue', keyName: 'C' }, { nope: true }] })
assert.equal(recovered.songs.length, 1)
assert.equal(recovered.songs[0]?.title, 'Blue')
console.log('Song analysis checks passed')
