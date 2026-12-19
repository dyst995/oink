export {
  FORMULA_PRESETS,
  KEY_OPTIONS,
  PATTERN_CATEGORIES,
  describePatternQuality,
  findPresetByFormula,
  formulaKindHint,
  formulaKindLabel,
  intervalName,
  intervalNameFromDegree,
  intervalShort,
  intervalShortFromDegree,
  isChordToneDegree,
  normalizeFormula,
  parseFormula,
  scaleThirdPairs,
  stepsBetweenTones,
  toneRole,
  type FormulaKind,
  type FormulaPreset,
  type FormulaTone,
  type ParsedFormula,
  type PatternCategory,
  type ThirdPair,
  type ThirdsDirection,
  type ThirdsPairs,
  type ToneRole,
} from '../../theory/formula.ts'

export {
  GUITAR_STRINGS,
  LETTER_PITCH,
  LETTERS,
  OPEN_MIDI,
  accidentalGlyph,
  guitarString,
  midiAt,
  mod12,
  mod7,
  parseKey,
  pitchClassAt,
  spellFromRoot,
  type GuitarString,
  type ParsedKey,
} from '../../theory/pitch.ts'

/** Frets shown on the explorer neck (0 = open). Extended past 12 so wrapping shapes stay continuous. */
export const FRET_COUNT = 15

const SINGLE_INLAY_FRETS = [3, 5, 7, 9, 15, 17, 19, 21] as const

export const INLAY_FRETS = {
  single: SINGLE_INLAY_FRETS,
  double: 12,
} as const
