import { centsBetween } from '../theory/pitch.ts'

export type PitchReading = {
  frequency: number | null
  confidence: number
  rms: number
  stable: boolean
}

/**
 * YIN pitch detector. `minHz` and `maxHz` keep the search inside the guitar range
 * so a strong harmonic is not reported as the note.
 */
export function detectPitch(
  buffer: Float32Array,
  sampleRate: number,
  options?: { minHz?: number; maxHz?: number; threshold?: number },
): { frequency: number | null; confidence: number } {
  const minHz = options?.minHz ?? 70
  const maxHz = options?.maxHz ?? 500
  const threshold = options?.threshold ?? 0.15
  const half = Math.floor(buffer.length / 2)
  if (half < 8 || sampleRate <= 0) return { frequency: null, confidence: 0 }
  const tauMin = Math.max(2, Math.floor(sampleRate / maxHz))
  const tauMax = Math.min(half - 1, Math.ceil(sampleRate / minHz))
  if (tauMax <= tauMin) return { frequency: null, confidence: 0 }
  const diff = new Float32Array(tauMax + 1)
  for (let tau = tauMin; tau <= tauMax; tau += 1) {
    let sum = 0
    for (let index = 0; index < half; index += 1) {
      const delta = (buffer[index] ?? 0) - (buffer[index + tau] ?? 0)
      sum += delta * delta
    }
    diff[tau] = sum
  }
  const norm = new Float32Array(tauMax + 1)
  norm[0] = 1
  let running = 0
  for (let tau = 1; tau <= tauMax; tau += 1) {
    running += diff[tau] ?? 0
    norm[tau] = running === 0 ? 1 : ((diff[tau] ?? 0) * tau) / running
  }
  let tau = -1
  for (let index = tauMin; index <= tauMax; index += 1) {
    if ((norm[index] ?? 1) < threshold) {
      tau = index
      while (tau + 1 <= tauMax && (norm[tau + 1] ?? 1) < (norm[tau] ?? 1)) tau += 1
      break
    }
  }
  if (tau < 0) {
    let best = 1
    for (let index = tauMin; index <= tauMax; index += 1) {
      if ((norm[index] ?? 1) < best) {
        best = norm[index] ?? 1
        tau = index
      }
    }
  }
  if (tau < 2) return { frequency: null, confidence: 0 }
  const previous = norm[tau - 1] ?? 1
  const current = norm[tau] ?? 1
  const next = norm[tau + 1] ?? current
  const denominator = 2 * current - next - previous
  const better = denominator === 0 ? tau : tau + (next - previous) / (2 * denominator)
  const period = Math.max(1, better)
  return { frequency: sampleRate / period, confidence: Math.max(0, Math.min(1, 1 - current)) }
}

export function rmsLevel(buffer: Float32Array): number {
  if (!buffer.length) return 0
  let sum = 0
  for (const sample of buffer) sum += sample * sample
  return Math.sqrt(sum / buffer.length)
}

export function medianFrequency(values: number[]): number | null {
  if (!values.length) return null
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : ((sorted[mid - 1] ?? 0) + sorted[mid]) / 2
}

export function readSignal(buffer: Float32Array, sampleRate: number, recent: number[]): PitchReading {
  const rms = rmsLevel(buffer)
  if (rms < 0.01) return { frequency: null, confidence: 0, rms, stable: false }
  const detected = detectPitch(buffer, sampleRate)
  if (!detected.frequency || detected.confidence < 0.8) {
    return { frequency: detected.frequency, confidence: detected.confidence, rms, stable: false }
  }
  const window = [...recent, detected.frequency].slice(-5)
  const center = medianFrequency(window)
  if (!center) return { frequency: detected.frequency, confidence: detected.confidence, rms, stable: false }
  const spread = Math.max(...window.map((value) => Math.abs(centsBetween(value, center))))
  return { frequency: center, confidence: detected.confidence, rms, stable: spread <= 8 && window.length >= 3 }
}

/** Test helper: a tone with optional harmonics and noise. */
export function synthesize(frequency: number, sampleRate: number, seconds: number, harmonics = [1], noise = 0, seed = 1): Float32Array {
  const length = Math.floor(sampleRate * seconds)
  const data = new Float32Array(length)
  let state = seed >>> 0
  const random = () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  for (let index = 0; index < length; index += 1) {
    let sample = 0
    harmonics.forEach((amplitude, partial) => {
      sample += amplitude * Math.sin((2 * Math.PI * frequency * (partial + 1) * index) / sampleRate)
    })
    if (noise) sample += noise * (random() * 2 - 1)
    data[index] = sample * 0.2
  }
  return data
}
