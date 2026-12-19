/**
 * In-tune plucked-string synthesis.
 * Pitch comes from a fractional Karplus–Strong delay, not oscillator partials.
 */

export function renderPluckedString(sampleRate: number, frequency: number, seconds: number): Float32Array {
  const rate = Math.max(8000, sampleRate)
  const hz = Math.min(rate / 4, Math.max(40, frequency))
  const length = Math.max(32, Math.floor(rate * Math.max(0.08, seconds)))
  const out = new Float32Array(length)
  const period = Math.max(2.2, rate / hz + 0.5)
  const delayLength = Math.ceil(period) + 3
  const delay = new Float32Array(delayLength)
  const burst = Math.max(3, Math.round(period))
  let previous = 0
  for (let index = 0; index < burst; index += 1) {
    const noise = Math.random() * 2 - 1
    previous = previous * 0.42 + noise * 0.58
    delay[index % delayLength] = previous
  }

  let write = burst % delayLength
  const decay = hz < 140 ? 0.9964 : hz < 280 ? 0.9948 : hz < 520 ? 0.9932 : 0.9914
  const brightness = hz < 180 ? 0.46 : hz < 400 ? 0.52 : 0.58

  for (let index = 0; index < length; index += 1) {
    const sample = readDelay(delay, write - period)
    out[index] = sample
    const next = readDelay(delay, write - period + 1)
    delay[write] = decay * (brightness * sample + (1 - brightness) * next)
    write = (write + 1) % delayLength
  }

  const fade = Math.min(length, Math.floor(rate * 0.03))
  for (let index = 0; index < fade; index += 1) {
    out[length - fade + index] *= 1 - index / fade
  }

  let peak = 0.0001
  for (let index = 0; index < length; index += 1) peak = Math.max(peak, Math.abs(out[index] ?? 0))
  const scale = 0.92 / peak
  for (let index = 0; index < length; index += 1) out[index] = (out[index] ?? 0) * scale
  return out
}

export function estimateFrequency(samples: Float32Array, sampleRate: number): number {
  const start = Math.min(samples.length - 8, Math.floor(sampleRate * 0.04))
  const windowLength = Math.min(samples.length - start, Math.floor(sampleRate * 0.18))
  if (windowLength < 32) return 0
  const minLag = Math.max(2, Math.floor(sampleRate / 1200))
  const maxLag = Math.min(windowLength - 2, Math.floor(sampleRate / 60))
  const scores = new Float32Array(maxLag + 2)
  let bestLag = minLag
  for (let lag = minLag; lag <= maxLag; lag += 1) {
    let sum = 0
    for (let index = 0; index < windowLength - lag; index += 1) {
      sum += (samples[start + index] ?? 0) * (samples[start + index + lag] ?? 0)
    }
    scores[lag] = sum
    if (sum > (scores[bestLag] ?? Number.NEGATIVE_INFINITY)) bestLag = lag
  }
  const previous = scores[bestLag - 1] ?? scores[bestLag] ?? 0
  const current = scores[bestLag] ?? 0
  const next = scores[bestLag + 1] ?? current
  const denom = previous - 2 * current + next
  const shift = denom === 0 ? 0 : (0.5 * (previous - next)) / denom
  return sampleRate / (bestLag + shift)
}

function readDelay(delay: Float32Array, position: number): number {
  const length = delay.length
  const wrapped = ((position % length) + length) % length
  const index = Math.floor(wrapped)
  const fraction = wrapped - index
  const next = (index + 1) % length
  return (delay[index] ?? 0) * (1 - fraction) + (delay[next] ?? 0) * fraction
}

export function pluckBuffer(ctx: AudioContext, frequency: number, seconds: number): AudioBuffer {
  const samples = renderPluckedString(ctx.sampleRate, frequency, seconds)
  const buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate)
  buffer.getChannelData(0).set(samples)
  return buffer
}
