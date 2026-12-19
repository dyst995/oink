import type { FormulaTone } from '../fretboard-module/theory.ts'
import { chordSymbol, transposeRoot, type ArpeggioQuality } from './theory.ts'

export type ArpeggioLesson = {
  character: string
  harmonic: string
  melodic: string
  exampleTitle: string
  exampleNotes: string
  exampleProgression: string
  targets: string
  resolution: string
}

type LessonSeed = {
  character: string
  harmonic: string
  melodic: string
  progression: (root: string) => string
  targets: string
  resolution: string
}

const SEEDS: Record<ArpeggioQuality['id'], LessonSeed> = {
  major: {
    character:
      'A major triad is stable because the root, major third, and perfect fifth line up with the first harmonics of the root. The major third is what makes the sound bright; the fifth confirms the center without adding tension.',
    harmonic:
      'This arpeggio is the major chord itself. Play it over I, IV, and V in a major key, and over the relative major of a minor key when that chord arrives. Over the tonic it states the key. Over IV or V it still spells those chords, so the line follows the harmony instead of floating above it.',
    melodic:
      'Target the third when you want the listener to hear major quality. The fifth is a stable resting place, and the root closes a phrase. Connect the chord tones with scale steps from the major scale so the line sings instead of leaping through the shape.',
    progression: (root) =>
      `${root} → ${transposeRoot(root, 5)} → ${transposeRoot(root, 7)} → ${root}`,
    targets: 'The third states the major quality. The root is the arrival point.',
    resolution: 'End on the root, or on the third if the next chord keeps the same major color.',
  },
  minor: {
    character:
      'A minor triad keeps the perfect fifth, so it still sounds settled, but the minor third sits a half step closer to the root. That smaller third is the source of the darker, more inward color.',
    harmonic:
      'This is the minor chord. Use it over i, iv, and v in minor, and over ii, iii, and vi in a major key. Over a minor tonic it confirms the mode. Over a major chord it clashes, because the minor third fights the major third of the harmony.',
    melodic:
      'Emphasize the minor third to establish the quality. The fifth supports the line without changing the mood. Resolve phrases to the root, and use neighboring scale tones from natural minor or Dorian depending on the tune.',
    progression: (root) =>
      `${root}m → ${transposeRoot(root, 5)}m → ${transposeRoot(root, 7)} → ${root}m`,
    targets: 'The minor third is the characteristic tone. The fifth keeps the line consonant.',
    resolution: 'The root is the usual close. The fifth can pause without fully resolving.',
  },
  diminished: {
    character:
      'A diminished triad stacks two minor thirds, so the outer notes form a tritone. There is no perfect fifth to stabilize the chord, which is why the sound is tense and unfinished.',
    harmonic:
      'This arpeggio spells a diminished chord and the upper structure of a dominant seventh. In major, the vii° chord is the usual home. Over V7 it outlines the third, fifth, and seventh, which is why a diminished arpeggio can intensify a dominant without naming the dominant root.',
    melodic:
      'The flat fifth is the tone that creates the pull. Approach it by step, then resolve it down to a chord tone of the next harmony. Do not linger on the diminished shape as if it were a stable tonic.',
    progression: (root) =>
      `${transposeRoot(root, 1)} → ${root}dim → ${transposeRoot(root, 1)}`,
    targets: 'The flat fifth carries the tension. The minor third keeps the chord minor in color.',
    resolution: 'The flat fifth usually falls by half step into the next chord.',
  },
  augmented: {
    character:
      'An augmented triad stacks two major thirds. The raised fifth removes the perfect fifth that normally anchors a major chord, so the sound floats and does not clearly point home.',
    harmonic:
      'Use it on an augmented chord, and as a color over a major tonic or dominant when the fifth rises to the sixth of the next chord. It is common as a passing sonority between IV and I, or as V+ resolving to I.',
    melodic:
      'The sharp fifth is the tone to feature. Because the chord is symmetric, any tone can sound like a temporary root, so return to a clear chord tone of the surrounding key before the phrase ends.',
    progression: (root) =>
      `${root} → ${root}aug → ${transposeRoot(root, 5)}`,
    targets: 'The sharp fifth is the characteristic tone. The major third keeps a bright edge.',
    resolution: 'The sharp fifth often rises by half step to the third of the next chord, or to the sixth of the key.',
  },
  major7: {
    character:
      'Major 7 adds a major seventh above the major triad. The seventh is a half step below the octave, so it colors the stable triad without the hard pull of a dominant seventh. The result is smooth and bright rather than restless.',
    harmonic:
      'This arpeggio is the major seventh chord. It fits Imaj7 and IVmaj7 in major, and the major seventh chords of jazz, R&B, and neo-soul. Over the plain major triad the seventh is an added color; over a dominant chord it is the wrong seventh.',
    melodic:
      'The third confirms major quality. The seventh is the characteristic color: feature it, then often resolve it up by half step to the root. Scale tones from the major scale connect the four chord tones into a phrase.',
    progression: (root) =>
      `${root}maj7 → ${transposeRoot(root, 9)}m7 → ${transposeRoot(root, 2)}m7 → ${transposeRoot(root, 7)}7`,
    targets: 'The third states major quality. The seventh supplies the major-seventh color.',
    resolution: 'The seventh tends to rise to the root. The third can stay as a common tone into the next minor seventh chord.',
  },
  dominant7: {
    character:
      'Dominant 7 keeps the major third and adds a minor seventh. The third and seventh form a tritone, which is unstable and wants to resolve. That tritone is why the chord sounds bluesy, tense, and directional.',
    harmonic:
      'This is the dominant seventh chord. Its strongest job is V7 resolving to I. It also appears as a secondary dominant, and as a static blues chord where the seventh is a color rather than a demand to resolve immediately.',
    melodic:
      'Target the third and the flat seventh: together they announce dominant function. In a resolving phrase, the third rises to the root of the next chord and the seventh falls to the third of the next chord. Over a blues dominant, both tones can be repeated as stable colors.',
    progression: (root) =>
      `${transposeRoot(root, 5)}maj7 → ${transposeRoot(root, 2)}m7 → ${transposeRoot(root, 7)}m7 → ${root}7`,
    targets: 'The third and the flat seventh create the dominant tension.',
    resolution: 'When the chord resolves down a fifth, the third rises by half step and the seventh falls by half step.',
  },
  minor7: {
    character:
      'Minor 7 adds a minor seventh to a minor triad. The minor third keeps the darker color, while the seventh softens the chord and makes it easy to move through. It is mellow and harmonically flexible.',
    harmonic:
      'This arpeggio is the minor seventh chord. It fits ii7, iii7, and vi7 in major, and i7 and iv7 in minor. It is a staple of jazz, soul, and funk vamps. Over a dominant chord the minor third is usually the wrong quality.',
    melodic:
      'The minor third establishes the quality. The seventh adds the relaxed minor-seventh color and can resolve down by step into the next chord. Dorian or natural minor scale tones connect the chord tones, depending on whether the sixth is major or minor.',
    progression: (root) =>
      `${root}m7 → ${transposeRoot(root, 5)}7 → ${transposeRoot(root, 10)}maj7 → ${transposeRoot(root, 3)}maj7`,
    targets: 'The minor third states the quality. The seventh keeps the line from sounding like a plain triad.',
    resolution: 'In a ii–V–I, the seventh of the minor chord often falls by half step to the third of the dominant.',
  },
  minorMajor7: {
    character:
      'Minor-major 7 places a major seventh above a minor triad. The minor third and major seventh are a wide, uneasy pair: the chord is minor, but the seventh pulls upward toward the octave instead of settling.',
    harmonic:
      'This is the tonic minor-major seventh of harmonic minor and melodic minor. Use it on i in minor-key jazz and classical writing, and as a darker color beside a major tonic. It does not substitute for a minor seventh chord, because the seventh is different.',
    melodic:
      'Feature the major seventh as the characteristic tone, and let the minor third keep the minor identity. The seventh often resolves up to the root. Harmonic minor or melodic minor scale tones are the natural connectors.',
    progression: (root) =>
      `${root}mMaj7 → ${transposeRoot(root, 5)}m7 → ${transposeRoot(root, 7)}7 → ${root}mMaj7`,
    targets: 'The minor third keeps the chord minor. The major seventh is the tense color tone.',
    resolution: 'The major seventh rises to the root. The minor third can hold into the next minor chord.',
  },
  halfDiminished7: {
    character:
      'Half-diminished 7 is a diminished triad plus a minor seventh. The flat fifth removes stability, and the minor seventh keeps the chord from sounding as fully diminished. The mood is tense, minor, and unfinished. Minor 7♭5 is the same chord: the same four tones, written from the seventh-chord name instead of the diminished name.',
    harmonic:
      'This arpeggio is the half-diminished seventh, also called minor 7♭5. It is the ii chord in minor keys, as in iiø7–V7–i. In major it can appear as viiø7. Play it over that chord; over a plain minor seventh the flat fifth will clash.',
    melodic:
      'The flat fifth and the minor third carry the half-diminished sound. In a minor ii–V, the flat fifth often falls to the third of the dominant, and the seventh falls to the third or stays as a common tone. Locrian is the usual scale around this chord.',
    progression: (root) =>
      `${root}m7♭5 → ${transposeRoot(root, 5)}7 → ${transposeRoot(root, 10)}m`,
    targets: 'The flat fifth is the unstable tone. The minor seventh distinguishes it from diminished 7.',
    resolution: 'In minor, the chord usually moves to V7. The flat fifth resolves down into that dominant.',
  },
  diminished7: {
    character:
      'Diminished 7 stacks minor thirds all the way up, so every other tone is a tritone away. The seventh is a diminished seventh, a half step below the minor seventh. The chord is fully symmetric and highly unstable.',
    harmonic:
      'This arpeggio is the diminished seventh chord. It functions as a leading-tone chord resolving to a minor or major tonic, and as a passing chord between diatonic harmonies. Because it is symmetric, the same shape repeats every three frets.',
    melodic:
      'Any tone can act as a leading tone to the next chord. Choose one diminished-seventh tone, resolve it by half step, and treat the other tones as the rest of that leading-tone harmony. The whole-half diminished scale is the usual connector.',
    progression: (root) =>
      `${root}dim7 → ${transposeRoot(root, 1)}m`,
    targets: 'The flat fifth and the diminished seventh create the stacked tritones.',
    resolution: 'Resolve one chord tone up by half step into the next root, third, or fifth.',
  },
}

export function lessonFor(
  root: string,
  quality: ArpeggioQuality,
  tones: readonly FormulaTone[],
): ArpeggioLesson {
  const seed = SEEDS[quality.id]
  const symbol = chordSymbol(root, quality)
  return {
    character: seed.character,
    harmonic: seed.harmonic,
    melodic: seed.melodic,
    exampleTitle: symbol,
    exampleNotes: tones.map((tone) => `${tone.name} (${tone.degreeLabel})`).join(', '),
    exampleProgression: seed.progression(root),
    targets: seed.targets,
    resolution: seed.resolution,
  }
}

export function inversionLesson(inversionLabel: string, bassName: string, bassDegree: string, chord: string): string {
  return `${inversionLabel} of ${chord} keeps the same chord tones. ${bassName}, the ${bassDegree}, is the lowest note, so the bass and the starting tone change while the harmony stays ${chord}. Moving from one inversion to the next lets a line travel by smaller steps instead of leaping back to the root each time.`
}

export function patternLesson(kind: string, label: string): string {
  if (kind === 'all') {
    return 'This view shows every chord tone in range, so you can see how the arpeggio repeats across the neck before choosing a fingering.'
  }
  if (kind === 'position') {
    return `${label} keeps the hand in one area. It is the practical shape for outlining the chord during a solo or a rhythm figure.`
  }
  if (kind === 'string-set') {
    return `${label} uses neighboring strings, which suits short phrases and chord-melody fragments.`
  }
  if (kind === 'skip') {
    return `${label} leaves a string unused, so the leaps are wider and the line sounds more open.`
  }
  if (kind === 'inversion') {
    return `${label} starts from a chord tone other than the root. Use it to connect into the next shape without jumping back to the lowest root.`
  }
  return label
}
