export type ToolLink = {
  to: string
  label: string
}

const LINKS: Record<string, ToolLink> = {
  'pulse-meter-notation': { to: '/metronome', label: 'Open metronome' },
  'subdivisions-syncopation-feel': { to: '/rhythm-lab', label: 'Open rhythm laboratory' },
  'working-with-the-metronome': { to: '/metronome', label: 'Open metronome' },
  'interval-names-and-quality': { to: '/intervals', label: 'Open interval explorer' },
  'interval-spelling-and-inversion': { to: '/intervals', label: 'Open interval explorer' },
  'intervals-in-music': { to: '/ear', label: 'Open ear training' },
  'intervals-on-the-neck': { to: '/intervals', label: 'Open interval explorer' },
  'major-scale-construction': { to: '/fretboard', label: 'Open scale explorer' },
  'scale-degrees-and-formulas': { to: '/fretboard', label: 'Open scale explorer' },
  'keys-signatures-circle': { to: '/harmony', label: 'Open harmony explorer' },
  'major-scale-on-neck': { to: '/fretboard', label: 'Open scale explorer' },
  'triad-construction': { to: '/triads', label: 'Open triad explorer' },
  'triad-inversions': { to: '/triads', label: 'Open triad explorer' },
  'triads-on-string-sets': { to: '/triads', label: 'Open triad explorer' },
  'triad-arpeggios': { to: '/arpeggios', label: 'Open arpeggios' },
  'diatonic-triads': { to: '/harmony', label: 'Open harmony explorer' },
  'triad-voice-leading': { to: '/triads', label: 'Open triad explorer' },
  'cadences-and-harmonic-motion': { to: '/harmony', label: 'Open harmony explorer' },
  'triads-in-progressions': { to: '/songs', label: 'Open song analysis' },
  'caged-navigation': { to: '/fretboard', label: 'Open scale explorer' },
  'pentatonic-and-blues': { to: '/fretboard', label: 'Open scale explorer' },
  'natural-minor-relative-parallel': { to: '/fretboard', label: 'Open scale explorer' },
  'seventh-chords': { to: '/voicings', label: 'Open voicing explorer' },
  'sevenths-on-guitar': { to: '/voicings', label: 'Open voicing explorer' },
  'diatonic-harmony': { to: '/harmony', label: 'Open harmony explorer' },
  'chord-extensions-sus-add': { to: '/voicings', label: 'Open voicing explorer' },
  'voice-leading-guide-tones': { to: '/voicings', label: 'Open voicing explorer' },
  'functional-progressions': { to: '/harmony', label: 'Open harmony explorer' },
  'secondary-dominants': { to: '/harmony', label: 'Open harmony explorer' },
  'borrowed-chords': { to: '/harmony', label: 'Open harmony explorer' },
  'modes-in-context': { to: '/fretboard', label: 'Open scale explorer' },
  'arpeggios-chord-tones': { to: '/arpeggios', label: 'Open arpeggios' },
  'improvising-through-changes': { to: '/improv', label: 'Open improvisation studio' },
  'melody-motif-phrasing': { to: '/compose', label: 'Open composition workspace' },
  'analyzing-real-music': { to: '/songs', label: 'Open song analysis' },
  'transposition-and-creation': { to: '/compose', label: 'Open composition workspace' },
}

export function toolLinkFor(topicId: string): ToolLink | null {
  return LINKS[topicId] ?? (topicId.includes('fret') || topicId.includes('neck') ? { to: '/fretboard', label: 'Open fretboard' } : null)
}
