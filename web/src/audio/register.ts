function pitchClassOf(value: number): number {
  return ((value % 12) + 12) % 12
}

export function midiForPitchClass(pitchClass: number, rootMidi = 60): number {
  const rootClass = pitchClassOf(rootMidi)
  const delta = (pitchClassOf(pitchClass) - rootClass + 12) % 12
  return rootMidi + delta
}

/** Walk pitch classes so a scale or arpeggio keeps rising instead of wrapping into one octave. */
export function midiLineFromPitchClasses(pitchClasses: readonly number[], rootMidi = 60): number[] {
  if (pitchClasses.length === 0) return []
  const notes = [midiForPitchClass(pitchClasses[0] ?? 0, rootMidi)]
  for (let index = 1; index < pitchClasses.length; index += 1) {
    const previous = notes[index - 1] ?? rootMidi
    const target = pitchClassOf(pitchClasses[index] ?? 0)
    let next = previous + 1
    while (pitchClassOf(next) !== target) next += 1
    notes.push(next)
  }
  return notes
}

/** Close voicing: first pitch class is the bass, later tones stack above it. */
export function midiChordFromPitchClasses(pitchClasses: readonly number[], bassMidi = 48): number[] {
  return midiLineFromPitchClasses(pitchClasses, bassMidi)
}

export function withOctaveAndDescent(midis: readonly number[]): number[] {
  if (midis.length === 0) return []
  const root = midis[0] ?? 60
  const top = midis[midis.length - 1] ?? root
  const octave = pitchClassOf(top) === pitchClassOf(root) && top > root ? top : root + 12
  const ascent = midis[midis.length - 1] === octave ? [...midis] : [...midis, octave]
  return [...ascent, ...ascent.slice(0, -1).reverse()]
}
