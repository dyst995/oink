import { intervalNameFromDegree, intervalShortFromDegree, type FormulaTone } from '../fretboard-module/theory.ts'
import type { TriadTone } from './theory.ts'

export function formulaTonesFromTriad(tones: readonly TriadTone[]): FormulaTone[] {
  return tones.map((tone) => ({
    degreeLabel: tone.degreeLabel,
    semitones: tone.semitones,
    pitchClass: tone.pitchClass,
    name: tone.name,
    isRoot: tone.role === 'root',
    role: tone.role,
    intervalName: intervalNameFromDegree(tone.degreeLabel, tone.semitones),
    intervalShort: intervalShortFromDegree(tone.degreeLabel, tone.semitones),
  }))
}
