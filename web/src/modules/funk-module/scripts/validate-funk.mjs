/**
 * Funk rhythm grid, generation, tempo, and playback checks.
 * Run: node src/modules/funk-module/scripts/validate-funk.mjs
 */

import { CATALOG, STAGES } from '../theory/catalog.ts'
import { fretText, placeChord } from '../theory/chords.ts'
import { DEFAULT_GENERATE, generateGroove } from '../theory/generate.ts'
import { CELLS_PER_BAR, barFromPattern, describeBar, repeatBeat } from '../theory/model.ts'
import { buildFunkSpec, grooveAttack, loopBounds, playhead, voicesFor } from '../theory/playback.ts'
import { beginnerLadder, oneTempoPerBar, spansFromRecipe } from '../theory/tempoPlan.ts'
import { normalizeStore } from '../storage.ts'
import { projectClock, startClock } from '../../rhythm-module/theory/schedule.ts'

let checks = 0

function assert(condition, message) {
  if (!condition) throw new Error(message)
  checks += 1
}

const ids = new Set()
for (const stage of STAGES) {
  assert(CATALOG.some((groove) => groove.stage === stage.id), `stage ${stage.id} has an exercise`)
}
for (const groove of CATALOG) {
  assert(!ids.has(groove.id), `unique id ${groove.id}`)
  ids.add(groove.id)
  assert(groove.bars.length >= 1 && groove.bars.length <= 8, `${groove.id} bar count`)
  for (const bar of groove.bars) {
    assert(bar.cells.length === CELLS_PER_BAR, `${groove.id} has 16 cells`)
  }
}

const eighths = CATALOG.find((groove) => groove.id === 'muted-eighths')
assert(eighths.bars[0].cells.every((cell, index) => cell.articulation === (index % 2 === 0 ? 'mute' : 'rest')), 'eighth mutes land on down and up')
const sixteenths = CATALOG.find((groove) => groove.id === 'muted-sixteenths')
assert(sixteenths.bars[0].cells.every((cell) => cell.articulation === 'mute'), 'sixteenth drill is continuous mutes')
const sustain = CATALOG.find((groove) => groove.id === 'sustained-chords')
assert(sustain.bars[0].cells[0].articulation === 'chord' && sustain.bars[0].cells[1].articulation === 'sustain', 'sustain follows the chord')
const fourBar = CATALOG.find((groove) => groove.id === 'one-chord-four')
assert(fourBar.bars.length === 4, 'four-bar groove')
assert(describeBar(repeatBeat('cxxx')).includes('C'), 'text pattern shows the chord')

const e9 = placeChord('dom9', 'E')
const a9 = placeChord('dom9', 'A')
const am7 = placeChord('min7', 'A')
assert(fretText(e9.frets) === 'x–7–6–7–7–7', 'E9 shape')
assert(fretText(a9.frets) === 'x–12–11–12–12–12', 'A9 shape')
assert(fretText(am7.frets) === '5–7–5–5–5–5', 'Am7 shape')
assert(e9.notes.includes('E') && e9.notes.includes('D') && e9.notes.includes('F#'), 'E9 notes')
assert(am7.notes.includes('A') && am7.notes.includes('C') && am7.notes.includes('G'), 'Am7 notes')

const ladder = beginnerLadder()
assert(ladder[0].bpm === 50 && ladder[4].bpm === 70 && ladder.at(-1).bpm === 50, 'beginner ladder')
const pyramid = spansFromRecipe({ kind: 'pyramid', start: 60, step: 5, barsEach: 2, count: 3 }, 60)
assert(pyramid.map((span) => span.bpm).join(',') === '60,65,70,65,60', 'pyramid tempos')
assert(oneTempoPerBar(4, 80).every((span) => span.bars === 1 && span.bpm === 80), 'one tempo per bar')

const repeated = generateGroove({ ...DEFAULT_GENERATE, difficulty: 1, subdivision: 'sixteenth', accentDensity: 0, seed: 3 })
const firstBeat = repeated.bars[0].cells.slice(0, 4).map((cell) => cell.articulation).join('')
assert(repeated.bars[0].cells.every((_, index) => repeated.bars[0].cells[index].articulation === repeated.bars[0].cells[index % 4].articulation), 'beginner beats repeat')
assert(firstBeat === 'mutemutemutemute', 'beginner sixteenths are muted')
const again = generateGroove({ ...DEFAULT_GENERATE, difficulty: 1, subdivision: 'sixteenth', accentDensity: 0, seed: 3 })
assert(JSON.stringify(again.bars) === JSON.stringify(repeated.bars), 'generator seed is stable')

const eighth = generateGroove({ ...DEFAULT_GENERATE, subdivision: 'eighth', difficulty: 3, seed: 9, syncopation: 0.2 })
assert(eighth.bars[0].cells.every((cell, index) => index % 2 === 0 || cell.articulation === 'rest'), 'eighth grid rests on the off sixteenths')

const restsOnly = generateGroove({
  ...DEFAULT_GENERATE,
  difficulty: 4,
  seed: 2,
  allow: { chord: false, mute: false, rest: true, sustain: false },
  chordDensity: 0,
  muteDensity: 0,
  restDensity: 1,
})
assert(restsOnly.bars[0].cells.every((cell) => cell.articulation === 'rest'), 'disallowed strokes become rests')

const lockedGroove = {
  ...repeated,
  bars: [barFromPattern('cxxxxxxxxxxxxxxx')],
}
lockedGroove.bars[0].cells[0].locked = true
lockedGroove.bars[0].cells[0].articulation = 'chord'
const kept = generateGroove({ ...DEFAULT_GENERATE, difficulty: 1, accentDensity: 0, seed: 4 }, lockedGroove)
assert(kept.bars[0].cells[0].articulation === 'chord' && kept.bars[0].cells[0].locked, 'locked cell survives regeneration')

const pushed = generateGroove({
  ...DEFAULT_GENERATE,
  bars: 1,
  difficulty: 5,
  subdivision: 'sixteenth',
  syncopation: 1,
  allow: { chord: true, mute: true, rest: true, sustain: true },
  seed: 11,
})
assert(pushed.bars[0].cells[15].articulation === 'chord', 'high syncopation anticipates the next bar')

const groove = {
  id: 'spec',
  name: 'Spec',
  stage: 4,
  summary: '',
  coaching: '',
  difficulty: 1,
  tab: '',
  collection: 'Curriculum',
  custom: false,
  bars: [repeatBeat('csss', 'dom9', 'E'), repeatBeat('xxxx'), repeatBeat('cxxx', 'dom9', 'A'), repeatBeat('----')],
}
const playback = {
  bpm: 60,
  countInBars: 1,
  repetitions: 2,
  click: 'quarter',
  accentDownbeat: true,
  accentBackbeat: true,
  layers: { click: true, chord: true, mute: true, accent: true },
  tempo: {
    kind: 'bars',
    loop: false,
    spans: [
      { bars: 1, bpm: 60 },
      { bars: 1, bpm: 90 },
    ],
  },
  loopStart: 0,
  loopEnd: 1,
  groove,
}

assert(loopBounds(groove, 0, 1).span === 2, 'loop covers two bars')
assert(playhead(2, groove, 0, 1).barIndex === 0, 'loop wraps to the first selected bar')
assert(voicesFor(playback, 0, 1).every((voice) => !voice.startsWith('funk-')), 'count-in is clicks only')
assert(voicesFor(playback, 0, 1).includes('accent'), 'count-in accents beat 1')
assert(!voicesFor(playback, 60, 1).includes('beat') && !voicesFor(playback, 60, 1).includes('accent'), 'quarter click skips the e')
assert(grooveAttack(playback, 0, 0) === 'funk-chord-h4', 'a chord followed by sustains holds')
assert(grooveAttack(playback, 0, 1) === null, 'sustain cells do not re-attack')

const spec = buildFunkSpec(() => playback)
const events = projectClock(spec, 960 * 6, 0, 60)
const countIn = events.filter((event) => event.tick < 960)
const played = events.filter((event) => event.tick >= 960)
assert(countIn.length === 16, 'one count-in bar of sixteenths')
assert(countIn.every((event) => event.voices.every((voice) => !voice.startsWith('funk-'))), 'count-in has no groove notes')
assert(played[0].voices.includes('funk-chord-h4'), 'first played chord is scheduled')
assert(Math.abs(played[1].time - played[0].time - 0.25) < 0.0001, 'sixteenths are a quarter of a beat at 60 BPM')
const barTwo = played.find((event) => event.tick === 960 + 960)
assert(barTwo && barTwo.bpm === 90, 'the second play bar changes BPM')
assert(events.at(-1).tick === 960 + 960 * 4 - 60, 'two repetitions of a two-bar loop then stop')

const resumed = startClock(90, 1.5, 960)
assert(resumed.tick === 960 && resumed.segments[0].tick === 960, 'playback can resume from a later tick')

const stored = normalizeStore({
  settings: { bpm: 9999, tempo: { kind: 'bars', spans: [{ bars: 0, bpm: 10 }] } },
  custom: [{ id: 'custom-1', name: 'Mine', bars: [{ cells: [{ articulation: 'chord', accent: true }], chordId: 'dom9', root: 'E' }] }],
})
assert(stored.settings.bpm === 300, 'BPM is clamped')
assert(stored.settings.tempo.spans[0].bars === 1, 'empty tempo bars become one bar')
assert(stored.custom[0].bars[0].cells.length === 16, 'short imported bars are padded')
assert(stored.custom[0].bars[0].cells[0].accent === true, 'accent survives import')

console.log(`Funk checks passed (${checks})`)
