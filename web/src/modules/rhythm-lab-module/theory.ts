import type { TimeSignature } from '../rhythm-module/theory/duration.ts'
import type { RhythmNote } from '../rhythm-module/theory/pattern.ts'

export const ODD_METERS: Record<string, { signature: TimeSignature; reading: string }> = {
  '5/4': { signature: { numerator: 5, denominator: 4, beatGroup: 1 }, reading: '1 2 3 4 5, accent 1 and 4' },
  '7/8': { signature: { numerator: 7, denominator: 8, beatGroup: 1 }, reading: '1 2 3 4 5 6 7, counted as 2+2+3' },
  '4/4': { signature: { numerator: 4, denominator: 4, beatGroup: 1 }, reading: '1 2 3 4' },
}

export function meterReading(meter: string): string {
  return ODD_METERS[meter]?.reading ?? ODD_METERS['4/4'].reading
}

export const READING_SIGNATURE: TimeSignature = { numerator: 4, denominator: 4, beatGroup: 1 }

export const READING_NOTES: RhythmNote[] = [
  { start: 0, ticks: 240, rest: false, accent: true, tied: false },
  { start: 240, ticks: 120, rest: false, accent: false, tied: false },
  { start: 360, ticks: 120, rest: false, accent: false, tied: false },
  { start: 480, ticks: 240, rest: true, accent: false, tied: false },
  { start: 720, ticks: 240, rest: false, accent: false, tied: false },
]
