import { chordTones, qualityById, romanForChord, type ChordQualityId } from '../../theory/harmony.ts'
import { parseKey } from '../../theory/pitch.ts'

const SUFFIX_QUALITY: readonly { suffix: string; quality: ChordQualityId }[] = [
  { suffix: 'm7b5', quality: 'halfDiminished7' },
  { suffix: 'min7b5', quality: 'halfDiminished7' },
  { suffix: 'ø7', quality: 'halfDiminished7' },
  { suffix: 'mMaj7', quality: 'minorMajor7' },
  { suffix: 'mmaj7', quality: 'minorMajor7' },
  { suffix: 'maj13', quality: 'major13' },
  { suffix: 'maj9', quality: 'major9' },
  { suffix: 'maj7', quality: 'major7' },
  { suffix: 'dim7', quality: 'diminished7' },
  { suffix: 'm11', quality: 'minor11' },
  { suffix: 'm9', quality: 'minor9' },
  { suffix: 'm7', quality: 'minor7' },
  { suffix: 'dim', quality: 'diminished' },
  { suffix: 'aug', quality: 'augmented' },
  { suffix: '13', quality: 'dominant13' },
  { suffix: '11', quality: 'dominant11' },
  { suffix: '9', quality: 'dominant9' },
  { suffix: '7', quality: 'dominant7' },
  { suffix: 'm', quality: 'minor' },
]

export function parseSongChord(token: string): { root: string; quality: ChordQualityId } | null {
  const normalized = token.trim().replace(/♭/g, 'b').replace(/♯/g, '#')
  const match = normalized.match(/^([A-Ga-g](?:bb|##|b|#)?)(.*)$/)
  if (!match) return null
  try {
    const root = parseKey(match[1] ?? '').name
    const suffix = (match[2] ?? '').replace(/♭/g, 'b')
    if (suffix === '' || suffix.toLowerCase() === 'maj') return { root, quality: 'major' }
    const found = SUFFIX_QUALITY.find((item) => item.suffix.toLowerCase() === suffix.toLowerCase())
    return found ? { root, quality: found.quality } : null
  } catch {
    return null
  }
}

export function analyzeProgression(keyName: string, progression: string) {
  return progression
    .split(/[\s,|]+/)
    .filter(Boolean)
    .map((token) => {
      const parsed = parseSongChord(token)
      if (!parsed) {
        return { token, roman: '—', chord: null }
      }
      const quality = qualityById(parsed.quality)
      return {
        token,
        roman: romanForChord(keyName, parsed.root, parsed.quality) ?? '—',
        chord: { tones: chordTones(parsed.root, quality) },
      }
    })
}
