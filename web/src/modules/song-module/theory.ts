import { diatonicChords, romanForChord, type ChordQualityId } from '../../theory/harmony.ts'

export function parseSongChord(token: string): { root: string; quality: ChordQualityId } {
  const minor = token.endsWith('m') || token.includes('m7')
  const root = token.replace(/maj7|m7|7|m/g, '')
  const quality: ChordQualityId = token.includes('maj7')
    ? 'major7'
    : token.includes('m7')
      ? 'minor7'
      : token.endsWith('7')
        ? 'dominant7'
        : minor
          ? 'minor'
          : 'major'
  return { root: root || 'C', quality }
}

export function analyzeProgression(keyName: string, progression: string) {
  const chords = diatonicChords(keyName, true)
  return progression
    .split(/[\s,|]+/)
    .filter(Boolean)
    .map((token) => {
      const parsed = parseSongChord(token)
      return {
        token,
        roman: romanForChord(keyName, parsed.root, parsed.quality) ?? '—',
        chord: chords.find((item) => item.root === parsed.root) ?? null,
      }
    })
}
