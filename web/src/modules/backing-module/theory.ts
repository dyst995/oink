import { chordSymbol, chordTones, diatonicChords, qualityById, type ChordQualityId } from '../../theory/harmony.ts'
import { parseFormula, parseKey } from '../../theory/formula.ts'

export const BACKING_FORMS = [
  { id: 'I-IV-V', degrees: [1, 4, 5] },
  { id: 'ii-V-I', degrees: [2, 5, 1] },
  { id: 'blues', degrees: [1, 1, 1, 1, 4, 4, 1, 1, 5, 4, 1, 5] },
] as const

export type BackingFormId = (typeof BACKING_FORMS)[number]['id']

export type BackingChord = {
  roman: string
  root: string
  quality: ChordQualityId
  label: string
  tones: ReturnType<typeof chordTones>
}

export function backingDegree(formId: BackingFormId, bar: number): number {
  const form = BACKING_FORMS.find((item) => item.id === formId) ?? BACKING_FORMS[0]
  return form.degrees[bar % form.degrees.length] ?? 1
}

function chordFromQuality(root: string, qualityId: ChordQualityId, roman: string): BackingChord {
  const quality = qualityById(qualityId)
  return {
    roman,
    root,
    quality: qualityId,
    label: `${chordSymbol(root, quality)} ${quality.label}`,
    tones: chordTones(root, quality),
  }
}

export function backingChord(keyName: string, formId: BackingFormId, bar: number): BackingChord {
  const degree = backingDegree(formId, bar)
  const scale = parseFormula('1 2 3 4 5 6 7', parseKey(keyName)).tones
  const root = scale[degree - 1]?.name ?? parseKey(keyName).name
  if (formId === 'blues') {
    const roman = degree === 1 ? 'I7' : degree === 4 ? 'IV7' : 'V7'
    return chordFromQuality(root, 'dominant7', roman)
  }
  if (formId === 'ii-V-I') {
    const chord = diatonicChords(keyName, true)[degree - 1]
    return chordFromQuality(chord?.root ?? root, chord?.quality.id ?? 'major7', chord?.roman ?? 'Imaj7')
  }
  const chord = diatonicChords(keyName)[degree - 1]
  return chordFromQuality(chord?.root ?? root, chord?.quality.id ?? 'major', chord?.roman ?? 'I')
}
