import type { FunkGroove, FunkStage } from './model.ts'
import { line, repeatBeat } from './model.ts'

export const STAGES: { id: FunkStage; title: string; blurb: string }[] = [
  { id: 1, title: 'Continuous strumming', blurb: 'Keep the hand moving. The click does not pause, and neither does your wrist.' },
  { id: 2, title: 'Accents', blurb: 'The arm keeps one motion. Only the volume changes.' },
  { id: 3, title: 'Silent strokes', blurb: 'The hand still travels. Some strokes miss the strings on purpose.' },
  { id: 4, title: 'Chord articulation', blurb: 'Sound, mute, and silence are three different fretting-hand jobs.' },
  { id: 5, title: 'Syncopation', blurb: 'Put the chord where the listener does not expect the downbeat.' },
  { id: 6, title: 'Single notes', blurb: 'One pitch, the same rhythmic control. Suggested frets sit under the grid.' },
  { id: 7, title: 'Complete grooves', blurb: 'One, two, and four bars you can loop. All of these are original practice grooves.' },
]

const curriculum = {
  collection: 'Curriculum',
  custom: false,
  tab: '',
} as const

function groove(
  id: string,
  stage: FunkStage,
  name: string,
  summary: string,
  coaching: string,
  bars: FunkGroove['bars'],
  difficulty: FunkGroove['difficulty'],
  tab = '',
): FunkGroove {
  return { id, stage, name, summary, coaching, bars, difficulty, ...curriculum, tab }
}

export const CATALOG: FunkGroove[] = [
  groove(
    'muted-eighths',
    1,
    'Muted eighth notes',
    'A mute on every downstroke and upstroke.',
    'Strum down on the number and up on “&”. Keep the fretting hand resting on the strings so nothing rings. If the arm stops, start again slower.',
    [repeatBeat('x-x-')],
    1,
  ),
  groove(
    'muted-sixteenths',
    1,
    'Muted sixteenth notes',
    'Sixteen equal mutes. Down, up, down, up.',
    'Say “1 e & a” out loud. The downstrokes are 1, &, and the upstrokes are e, a. Stay loose. Scratch, do not chop.',
    [repeatBeat('xxxx')],
    1,
  ),
  groove(
    'eighth-sixteenth',
    1,
    'Eighths into sixteenths',
    'One bar of eighths, then one bar of sixteenths, then eighths again.',
    'The hand does not reset between bars. In the eighth-note bar, touch the strings on the number and “&”. In the sixteenth-note bar, touch on every stroke. Set the click to sixteenth notes if you want the arm speed to stay the same.',
    [repeatBeat('x-x-'), repeatBeat('xxxx'), repeatBeat('x-x-')],
    2,
  ),
  groove(
    'soft-loud',
    1,
    'Soft and loud strokes',
    'Quiet downstroke, louder upstroke, all the way across the bar.',
    'The loud stroke is an accent, marked >. Use a smaller motion for the quiet stroke and a slightly faster one for the accent. Do not speed up when you play louder.',
    [repeatBeat('x-X-')],
    2,
  ),
  groove(
    'matched-directions',
    1,
    'Matched down and up',
    'Sixteenth-note mutes with no accent. Down and up should sound like twins.',
    'Record one bar. If the upstrokes are thinner, you are lifting the pick off the strings. Let the upstroke travel through the same strings as the downstroke.',
    [repeatBeat('xxxx')],
    2,
  ),

  groove(
    'accent-numbers',
    2,
    'Accent the numbered beats',
    'The “1 2 3 4” strokes are louder. The e, &, and a stay soft.',
    'Keep every stroke the same length. Only the numbered beats get the extra push. The soft strokes still touch the strings.',
    [repeatBeat('Xxxx')],
    1,
  ),
  groove(
    'accent-e',
    2,
    'Accent the “e”',
    'The second sixteenth of every beat is the loud one.',
    'This is the first time the accent is not on the click. Say the count and punch only “e”.',
    [repeatBeat('xXxx')],
    2,
  ),
  groove(
    'accent-and',
    2,
    'Accent the “&”',
    'The third sixteenth, the upstroke on “&”, is the loud one.',
    'Funk lives here. The numbered beat stays soft so the “&” can answer it.',
    [repeatBeat('xxXx')],
    2,
  ),
  groove(
    'accent-a',
    2,
    'Accent the “a”',
    'The last sixteenth of every beat is the loud one.',
    'The “a” leans into the next beat. Do not rush it. It belongs to the beat you are in.',
    [repeatBeat('xxxX')],
    2,
  ),
  groove(
    'accent-two-four',
    2,
    'Accent beats 2 and 4',
    'Beats 2 and 4 get the accent. Beats 1 and 3 stay even.',
    'This is the backbeat. Nod on 2 and 4 if it helps. The other sixteenths stay quiet and even.',
    [line(['xxxx', 'Xxxx', 'xxxx', 'Xxxx'])],
    2,
  ),
  groove(
    'accent-alternate',
    2,
    'Alternating accent spots',
    'Bar 1 accents every “e”. Bar 2 accents every “a”.',
    'Finish the whole bar before you move the accent. If you lose the spot, look at the highlighted cell, not your hands.',
    [repeatBeat('xXxx'), repeatBeat('xxxX')],
    3,
  ),
  groove(
    'accent-scattered',
    2,
    'A scattered accent bar',
    'Each beat puts the accent one sixteenth later.',
    'This bar is fixed, so you can learn it. When it feels easy, open the generator and ask for a new accent pattern at the same tempo.',
    [line(['Xxxx', 'xXxx', 'xxXx', 'xxxX'])],
    3,
  ),

  groove(
    'rest-down-up',
    3,
    'Sound, skip, sound, skip',
    'X – X – in every beat. The silent strokes are still down or up.',
    'On the dash, the hand moves but the pick stays clear of the strings. Do not freeze. The next X should arrive because the hand was already moving.',
    [repeatBeat('x-x-')],
    1,
  ),
  groove(
    'rest-off',
    3,
    'Skip, sound, skip, sound',
    '– X – X. The attacks sit on the upstrokes.',
    'The downstroke misses. The upstroke touches. Say “miss, scratch, miss, scratch”.',
    [repeatBeat('-x-x')],
    1,
  ),
  groove(
    'rest-ends',
    3,
    'Sound, skip, skip, sound',
    'X – – X. Two silent strokes in the middle of the beat.',
    'The two dashes are the danger. Keep the wrist pendulum the same size or the last X will be late.',
    [repeatBeat('x--x')],
    2,
  ),
  groove(
    'rest-middle',
    3,
    'Skip, sound, sound, skip',
    '– X X –. The two sounds are the “e” and the “&”.',
    'Beat 1’s downstroke is silent. Do not “catch up” by rushing the two scratches.',
    [repeatBeat('-xx-')],
    2,
  ),
  groove(
    'rest-runs',
    3,
    'Three silent strokes',
    'One mute, then three misses, in every beat.',
    'This is the control drill for not panicking in the gaps. The mute on the number is the only contact.',
    [repeatBeat('x---')],
    2,
  ),
  groove(
    'offbeat-sixteenth',
    3,
    'Offbeat sixteenths',
    'The only contact is the “&”.',
    'Three motions, one scratch. Count all four syllables or the “&” will drift early.',
    [repeatBeat('--x-')],
    3,
  ),
  groove(
    'irregular-rests',
    3,
    'Irregular rests',
    'The gap changes every beat, including a rest that crosses into the next beat’s idea.',
    'Learn one beat at a time, then join them. The hand motion stays in sixteenth notes the whole bar.',
    [line(['x-x-', 'x---', 'x-x-', '--x-'])],
    3,
  ),
  groove(
    'mixed-rests',
    3,
    'Mixed rest placement',
    'A bar that does not repeat a cell. The rests are on purpose.',
    'Clap the X strokes once before you strum. Then strum only those, with the silent strokes still moving.',
    [line(['x--x', '-x-x', 'x---', '-xx-'])],
    3,
  ),
  groove(
    'across-beats',
    3,
    'Rests across the beat',
    'The only scratch is on “a”, which points at the next beat.',
    'Feel the numbered beat go by with no contact. The sound lands just before the next number. When you loop, the last “a” points at beat 1.',
    [repeatBeat('---x')],
    4,
  ),

  groove(
    'chord-on-1',
    4,
    'Chord on the number',
    'C X X X. The chord is on the downstroke. Three mutes follow.',
    'Fret E9 for the C, then loosen the fretting fingers just enough that the X strokes have no pitch. The fingers can stay touching the strings.',
    [repeatBeat('cxxx', 'dom9', 'E')],
    1,
  ),
  groove(
    'chord-on-e',
    4,
    'Chord on the “e”',
    'X C X X. The chord is the second sixteenth.',
    'The first stroke is a mute, so the chord is late on purpose. Release the chord before the next X.',
    [repeatBeat('xCxx', 'dom9', 'E')],
    2,
  ),
  groove(
    'chord-on-and',
    4,
    'Chord on the “&”',
    'X X C X. The chord is the upstroke on “&”.',
    'This is a short stab. It should be gone before the “a”.',
    [repeatBeat('xxCx', 'dom9', 'E')],
    2,
  ),
  groove(
    'chord-on-a',
    4,
    'Chord on the “a”',
    'X X X C. The chord is the last sixteenth.',
    'Do not let it spill into the next beat unless the next cell is S. Here the next cell is X, so release immediately.',
    [repeatBeat('xxxC', 'dom9', 'E')],
    2,
  ),
  groove(
    'chord-ends',
    4,
    'Chord, mutes, chord',
    'C X X C in every beat.',
    'Two chords in one beat. The second one is an upstroke. Keep it as short as the first.',
    [repeatBeat('cxxc', 'dom9', 'E')],
    3,
  ),
  groove(
    'chord-offs',
    4,
    'Chords on the offbeats',
    'X C X C. Sound, mute, sound, mute, starting with a mute.',
    'The mutes are ghost notes under the chords. They should be much quieter than the C strokes.',
    [repeatBeat('xCxC', 'dom9', 'E')],
    3,
  ),
  groove(
    'chord-gap',
    4,
    'Chord, silence, mute, chord',
    'C – X C. One stroke misses the strings.',
    'The dash is a real motion. If you skip the motion, the following mute is early.',
    [repeatBeat('c-xc', 'dom9', 'E')],
    3,
  ),
  groove(
    'mute-gap',
    4,
    'Mute, chord, silence, mute',
    'X C – X. The silence sits after the chord.',
    'Release the fretting hand during the dash so the silence is clean, then mute again on “a”.',
    [repeatBeat('xC-x', 'dom9', 'E')],
    3,
  ),
  groove(
    'short-stabs',
    4,
    'Short chord stabs',
    'A chord on the number, then three silent strokes.',
    'This is the “hit and get out” sound. The three dashes are the hand recovering, not a rest in the air.',
    [repeatBeat('c---', 'dom9', 'E')],
    2,
  ),
  groove(
    'sustained-chords',
    4,
    'Sustained chords',
    'C S S S. The chord rings for the whole beat.',
    'Strike once. Leave the fretting fingers down through the S cells. The picking hand can keep moving without touching the strings.',
    [repeatBeat('csss', 'dom9', 'E')],
    2,
  ),
  groove(
    'release-now',
    4,
    'Release right after the chord',
    'The chord is accented and the next mute is accented too, so you can hear whether the mute still has pitch.',
    'If the X sounds like a note, you did not release. Loosen the fret hand the instant the chord speaks.',
    [repeatBeat('cXxx', 'dom9', 'E')],
    3,
  ),
  groove(
    'mutes-between',
    4,
    'A beat of mutes between chords',
    'A chord stab, a whole beat of mutes, and the same again.',
    'The mute beat is not a break. It is the groove. Stay in time through the scratches before the chord returns.',
    [line(['cxxx', 'xxxx', 'cxxx', 'xxxx'], 'dom9', 'E')],
    3,
  ),
  groove(
    'attack-lengths',
    4,
    'Four attack lengths',
    'A one-cell stab, a held chord, a chord plus one mute, and a chord with a short tail.',
    'Each beat asks for a different fretting-hand length. Change the length, not the strumming speed.',
    [line(['c---', 'csss', 'cx--', 'cxxx'], 'dom9', 'E')],
    4,
  ),
  groove(
    'chord-change',
    4,
    'Change chords without dropping the rhythm',
    'The same C X X X pattern. Bar 1 is E9. Bar 2 is A9.',
    'Move the shape during the last mute of bar 1. The first chord of bar 2 should arrive on the downbeat, not after it. If the change is late, slow the tempo and change on beat 4’s “a”.',
    [repeatBeat('cxxx', 'dom9', 'E'), repeatBeat('cxxx', 'dom9', 'A')],
    3,
  ),

  groove(
    'eighth-off',
    5,
    'Eighth-note offbeats',
    'The chord is only on “&”.',
    'This is the basic displaced accent. The numbered beats are silent strokes. Let the click be the thing you do not play.',
    [repeatBeat('--c-', 'dom9', 'E')],
    2,
  ),
  groove(
    'sixteenth-e',
    5,
    'Late by one sixteenth',
    'A mute on the beat, the chord on “e”.',
    'You are delaying the chord. The click and the chord should not happen together.',
    [repeatBeat('xcxx', 'dom9', 'E')],
    3,
  ),
  groove(
    'sixteenth-a',
    5,
    'Anticipated sixteenths',
    'The chord is on “a”, one sixteenth early for the next beat.',
    'Hear the chord as belonging to the next number. The next number itself is a mute, so the anticipation is the only chord.',
    [repeatBeat('---c', 'dom9', 'E')],
    3,
  ),
  groove(
    'anticipated-beats',
    5,
    'Anticipate beats 2 and 4',
    'The chord lands on the “a” before beat 2 and beat 4. Those beats start with a rest.',
    'Play the chord, then let the downbeat go by in silence. That silence is what makes it feel early.',
    [line(['xxxc', '-xxx', 'xxxc', '-xxx'], 'dom9', 'E')],
    4,
  ),
  groove(
    'delayed-chords',
    5,
    'Delayed chords',
    'Every chord waits until “e”. The beat itself is a mute.',
    'If you play the chord with the click, you are early. Wait for “e”.',
    [line(['xcxx', 'xcxx', 'xCxx', 'xcxx'], 'dom9', 'E')],
    3,
  ),
  groove(
    'tie-across-beat',
    5,
    'Chord tied across the beat',
    'The chord starts on “a” and rings through the next downbeat.',
    'S means “do not strike again”. The sound you hear on the number is the chord you already played.',
    [line(['xxxc', 'sxxx', 'xxxc', 'sxxx'], 'dom9', 'E')],
    4,
  ),
  groove(
    'across-the-bar',
    5,
    'Syncopation across the bar line',
    'Bar 1 ends with a chord on the last sixteenth. Bar 2 lets it ring instead of striking beat 1.',
    'Loop both bars. The last C of bar 1 is the downbeat of bar 2, played early. Do not add another hit on bar 2’s “1”.',
    [line(['xxxx', 'xxxx', 'cxxx', 'xxxC'], 'dom9', 'E'), line(['sxxx', 'Cxxx', 'xxcx', 'xxxx'], 'dom9', 'E')],
    4,
  ),
  groove(
    'combined-funk-cell',
    5,
    'Accents, ghosts, and rests together',
    'One bar that mixes a ghost mute, a rest, an accent, and an offbeat chord.',
    'Ghost notes are the quiet X strokes. Accents are the > marks. Play the bar slowly until you can say which job each cell is doing.',
    [line(['xc-x', 'C--x', 'xcxc', '--c-'], 'dom9', 'E')],
    5,
  ),

  groove(
    'note-and-mute',
    6,
    'Note, mute, note, mute',
    'Sounded and muted sixteenths on one string.',
    'Every C is the fretted note in the tab. Every X is that same string, muted by relaxing the finger so it touches the string without pressing. The other strings stay quiet.',
    [repeatBeat('cxcx', 'octave', 'E')],
    1,
    `e|----------------|
B|----------------|
G|----------------|
D|----------------|
A|7-x-7-x-7-x-7-x-|
E|----------------|
Play the A-string 7th fret on every C. X is the same fret, unpressed.`,
  ),
  groove(
    'single-rhythm',
    6,
    'A one-note rhythm',
    'The note is only on the number. A mute answers on “a”.',
    'This is still one pitch. The rhythm is the lesson, not the notes.',
    [repeatBeat('c--x', 'octave', 'A')],
    2,
    `e|----------------|
B|----------------|
G|----------------|
D|----------------|
A|12--x-12--x-----|
E|----------------|
A on the A string, 12th fret. Repeat the cell for every beat.`,
  ),
  groove(
    'one-string-strum',
    6,
    'Strum wide, let one string speak',
    'The right hand strums several strings. Only one is allowed to ring.',
    'On C, fret the D-string note and lay the other fingers lightly across the rest of the strings so they scratch. On X, release the D string too. The arm motion does not get smaller.',
    [repeatBeat('cxxx', 'partial', 'E')],
    2,
    `e|x-x-x-x-|
B|x-x-x-x-|
G|x-x-x-x-|
D|7-x-x-x-|
A|x-x-x-x-|
E|x-x-x-x-|
Only the D string, 7th fret, is allowed to have a pitch. x means a muted scratch.`,
  ),
  groove(
    'octave-stabs',
    6,
    'Octave stabs',
    'Both octave notes on the number, then three silent strokes.',
    'Index on the A string, ring finger on the G string, and the index also mutes the D string in between. Strike both notes together.',
    [repeatBeat('c---', 'octave', 'E')],
    2,
    `e|----------------|
B|----------------|
G|9---------------|
D|----------------|
A|7---------------|
E|----------------|
E octave. Move the same shape to play the A version in the chord panel.`,
  ),
  groove(
    'pentatonic-riff',
    6,
    'Minor pentatonic riff',
    'Two bars. Play the tab notes in order, one per C cell.',
    'Bar 1 has four notes: A, C, D, E. Bar 2 has three: D, C, A, then space. The X cells are muted scratches on the same string you just played. It is A minor pentatonic, the scale of the minor-seventh chord.',
    [line(['c--x', 'c--x', 'c--x', 'c--x'], 'min7', 'A'), line(['c--x', 'c--x', 'c---', '----'], 'min7', 'A')],
    3,
    `Notes in order, one per sounded cell:
Bar 1: A  C  D  E
Bar 2: D  C  A

e|------------------------|
B|------------------------|
G|------------------------|
D|--------5--7--5---------|
A|5--8--7-----------5-----|
E|------------------------|`,
  ),
  groove(
    'riff-variation',
    6,
    'The same riff, three rhythms',
    'A, C, D, E, but the grid changes every bar.',
    'Do not change the frets when the rhythm changes. Bar 1 is spacious, bar 2 is on the offbeats, bar 3 is straight sixteenths of note and mute.',
    [
      line(['c---', 'c---', 'c---', 'c---'], 'min7', 'A'),
      line(['--c-', '--c-', '--c-', '--c-'], 'min7', 'A'),
      line(['cxcx', 'cxcx', 'cxcx', 'cxcx'], 'min7', 'A'),
    ],
    3,
    `Same four notes in every bar: A, C, D, E.
A string 5, A string 8, D string 5, D string 7.
Only the rhythm changes.`,
  ),
  groove(
    'mute-the-others',
    6,
    'Mute the strings you are not playing',
    'A sounded note and a mute on every eighth note.',
    'After each note, check that the open strings did not ring. Rest a spare finger on the low E and the top two strings. The mute cells are your proof that the extra strings are quiet.',
    [repeatBeat('c-x-', 'octave', 'E')],
    3,
    `e|----------------|
B|----------------|
G|----------------|
D|----------------|
A|7-x-7-x-7-x-7-x-|
E|----------------|
If you hear an open string, stop and reset the fretting-hand mute before you raise the tempo.`,
  ),

  groove(
    'one-chord-bar',
    7,
    'One-chord groove',
    'E9 for one bar. Accents on beat 2, chords on the “&” of 3 and 4.',
    'Loop this until the mutes feel automatic. Then turn on a tempo ladder and climb only while the X strokes stay pitchless.',
    [line(['cxxx', 'Cxxx', 'xxcx', 'xxcx'], 'dom9', 'E')],
    2,
  ),
  groove(
    'one-chord-two',
    7,
    'One-chord groove, two bars',
    'Bar 2 answers bar 1 by leaving beat 1 silent and stabbing the “&”.',
    'Stay on E9. The change is rhythmic, not harmonic. Count both bars as one idea.',
    [
      line(['cxxx', 'Cxxx', 'xxcx', 'x-x-'], 'dom9', 'E'),
      line(['-xcx', 'Cxxx', 'xxcx', 'xxxC'], 'dom9', 'E'),
    ],
    3,
  ),
  groove(
    'one-chord-four',
    7,
    'One-chord groove, four bars',
    'The same E9 shape. Each bar adds one idea: mutes, backbeat, stabs, then a syncopation.',
    'Practice bar by bar with the loop controls, then loop all four. You do not need a new chord.',
    [
      repeatBeat('x-x-', 'dom9', 'E'),
      line(['xxxx', 'Xxxx', 'xxxx', 'Xxxx'], 'dom9', 'E'),
      line(['cxxx', 'Cxxx', 'xxcx', 'xxcx'], 'dom9', 'E'),
      line(['xxxc', '-xxx', 'cxxx', 'X-xC'], 'dom9', 'E'),
    ],
    4,
  ),
  groove(
    'two-chord',
    7,
    'Two-chord groove',
    'E9 for a bar, A9 for a bar, same rhythmic skeleton.',
    'The shape slides up five frets. Change late in bar 1, during the mutes, so bar 2’s downbeat is already A9.',
    [
      line(['cxxx', 'Cxxx', 'xxcx', 'xcxc'], 'dom9', 'E'),
      line(['cxxx', 'Cxxx', 'xxcx', 'xcxc'], 'dom9', 'A'),
    ],
    3,
  ),
  groove(
    'syncopated-chords',
    7,
    'Syncopated chord groove',
    'The chords sit on “a” and the following beat is empty or muted.',
    'Two bars of E9. The push is into beat 2 and beat 4. Let those downbeats stay quiet.',
    [
      line(['xxxc', '-xxc', 'xxxc', '-xxC'], 'dom9', 'E'),
      line(['sxxc', '-xxx', 'cxxc', '---c'], 'dom9', 'E'),
    ],
    4,
  ),
  groove(
    'rests-groove',
    7,
    'Groove with rests',
    'Long gaps, then a chord that has to be exactly on “&” or “a”.',
    'The dashes are the hardest part. If the chord after a gap is late, the gap was a freeze. Keep moving.',
    [line(['c-x-', '--x-', 'c-x-', '--c-'], 'dom9', 'E'), line(['--c-', 'x---', 'c---', '--xC'], 'dom9', 'E')],
    4,
  ),
  groove(
    'ghost-groove',
    7,
    'Ghost-note groove',
    'Almost all mutes, with a few chords poking out.',
    'The X strokes are the bed. If they get as loud as the chords, the groove turns into strumming. Whisper the ghosts.',
    [line(['xcxc', 'Xxxx', 'xcxc', 'Xxxx'], 'min7', 'A'), line(['xcxx', 'xXxx', 'xxcx', 'XxxX'], 'min7', 'A')],
    3,
  ),
  groove(
    'single-note-groove',
    7,
    'Single-note groove',
    'A two-bar A minor pentatonic line with scratches around it.',
    'Sounded notes in order: A C D, then E D C A. Keep the unused strings muted.',
    [line(['c--x', 'c--x', 'c---', 'x-x-'], 'min7', 'A'), line(['c--x', 'c--x', 'c--x', 'c---'], 'min7', 'A')],
    3,
    `Bar 1 notes: A, C, D
Bar 2 notes: E, D, C, A
A string 5 and 8, D string 5 and 7, then back down.`,
  ),
  groove(
    'octave-groove',
    7,
    'Octave groove',
    'E octaves with ghost scratches and a push into the next bar.',
    'Every C is both octave notes together. The last C of the second bar anticipates beat 1 when you loop.',
    [
      line(['c---', 'x-x-', 'c---', 'xCx-'], 'octave', 'E'),
      line(['c-x-', '---c', 'x-c-', 'xxxC'], 'octave', 'E'),
    ],
    4,
    `e|----------------|
B|----------------|
G|9-------9-------|
D|----------------|
A|7-------7-------|
E|----------------|
Same E octave on every C.`,
  ),
  groove(
    'mixed-groove',
    7,
    'Chords and a single-note answer',
    'Two bars of E9, then two bars of a single-note answer.',
    'Bars 1 and 2 are the chord. Bars 3 and 4 leave the chord and play E, G, A on the D and G strings, one note per C. The scratches continue under both.',
    [
      line(['cxxx', 'Cxxx', 'xxcx', 'x-xc'], 'dom9', 'E'),
      line(['cxxx', 'xxCx', 'x---', 'xxxC'], 'dom9', 'E'),
      line(['c--x', 'c--x', 'c---', 'x-x-'], 'partial', 'E'),
      line(['c--x', 'c---', '--c-', '----'], 'partial', 'E'),
    ],
    4,
    `Bars 3–4, one note per C:
G string 9 (E), G string 12 (G), D string 7 (A), then E again.
The partial shape in the chord panel is the double-stop you can return to.`,
  ),
]

export function catalogGroove(id: string): FunkGroove | null {
  return CATALOG.find((groove) => groove.id === id) ?? null
}
