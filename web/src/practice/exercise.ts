export type ExerciseTarget = {
  reps?: number
  bpm?: number
  questions?: number
}

export type Exercise = {
  id: string
  module: string
  title: string
  route: string
  config: Record<string, string | number | boolean>
  target: ExerciseTarget
}

export const EXERCISE_CATALOG: readonly Exercise[] = [
  { id: 'fretboard-c-major', module: 'fretboard', title: 'C major on the neck', route: '/fretboard', config: { key: 'C', formula: '1 2 3 4 5 6 7' }, target: { reps: 1 } },
  { id: 'triads-c-major', module: 'triads', title: 'C major triads', route: '/triads', config: { root: 'C' }, target: { reps: 8 } },
  { id: 'arpeggio-cmaj7', module: 'arpeggios', title: 'Cmaj7 arpeggio', route: '/arpeggios', config: { root: 'C', quality: 'major7' }, target: { reps: 20 } },
  { id: 'metro-80', module: 'metronome', title: 'Metronome at 80', route: '/metronome', config: { bpm: 80 }, target: { bpm: 80 } },
  { id: 'funk-muted-eighths', module: 'funk', title: 'Muted eighth notes', route: '/funk', config: { groove: 'muted-eighths' }, target: { reps: 5 } },
  { id: 'ear-intervals', module: 'ear', title: 'Interval recognition', route: '/ear', config: { skill: 'interval' }, target: { questions: 20 } },
  { id: 'ear-higher-lower', module: 'ear', title: 'Higher or lower', route: '/ear', config: { skill: 'higher-lower' }, target: { questions: 10 } },
  { id: 'voicings-cmaj7', module: 'voicings', title: 'Cmaj7 voicings', route: '/voicings', config: { root: 'C', quality: 'major7' }, target: { reps: 8 } },
  { id: 'technique-alternate', module: 'technique', title: 'Alternate picking', route: '/technique', config: { drill: 'alternate' }, target: { reps: 10, bpm: 80 } },
  { id: 'transcription-short', module: 'transcription', title: 'Short melody', route: '/transcription', config: { length: 4 }, target: { questions: 3 } },
]

export function exerciseById(id: string): Exercise | undefined {
  return EXERCISE_CATALOG.find((item) => item.id === id)
}
