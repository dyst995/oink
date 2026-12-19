export type Timbre = 'sine' | 'triangle' | 'guitar'

export type ToneEvent = {
  frequency: number
  timbre: Timbre
  duration: number
  delay: number
  gain?: number
}

type Live = {
  source: AudioScheduledSourceNode
  gain: GainNode
  extras: AudioNode[]
}

const GUITAR_PARTIALS = [1, 0.48, 0.26, 0.14, 0.08, 0.045] as const

/**
 * Pitched tones for ear training and Hear playback.
 * Frequencies are set on oscillators directly.
 * Nothing is pitched by changing a sample's playback rate.
 */
export class ToneBench {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private compressor: DynamicsCompressorNode | null = null
  private live: Live[] = []
  private listeners = new Set<(playing: boolean) => void>()
  private sounding = false
  private timer = 0
  volume = 0.45

  subscribe(listener: (playing: boolean) => void): () => void {
    this.listeners.add(listener)
    listener(this.sounding)
    return () => this.listeners.delete(listener)
  }

  private setSounding(value: boolean) {
    if (this.sounding === value) return
    this.sounding = value
    this.listeners.forEach((listener) => listener(value))
  }

  setVolume(value: number) {
    this.volume = Math.min(1, Math.max(0, value))
    if (this.master) this.master.gain.value = this.volume
  }

  async resume() {
    const ctx = this.ensure()
    if (ctx.state !== 'running') await ctx.resume()
  }

  play(events: ToneEvent[]) {
    this.stop()
    const ctx = this.ensure()
    void ctx.resume()
    const start = ctx.currentTime + 0.04
    const count = Math.max(1, events.length)
    let end = 0
    for (const event of events) {
      this.schedule(ctx, start + Math.max(0, event.delay), event, 0.9 / Math.sqrt(count))
      end = Math.max(end, event.delay + event.duration)
    }
    this.setSounding(events.length > 0)
    window.clearTimeout(this.timer)
    this.timer = window.setTimeout(() => this.setSounding(false), Math.max(200, (end + 0.28) * 1000))
  }

  stop() {
    window.clearTimeout(this.timer)
    this.setSounding(false)
    const ctx = this.ctx
    const now = ctx?.currentTime ?? 0
    for (const node of this.live) {
      try {
        node.gain.gain.cancelScheduledValues(now)
        const current = Math.max(0.0001, node.gain.gain.value)
        node.gain.gain.setValueAtTime(current, now)
        node.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03)
        node.source.stop(now + 0.04)
        window.setTimeout(() => {
          node.gain.disconnect()
          node.extras.forEach((extra) => extra.disconnect())
        }, 50)
      } catch {
        /* already stopped */
      }
    }
    this.live = []
  }

  private schedule(ctx: AudioContext, when: number, event: ToneEvent, scale: number) {
    const duration = Math.max(0.12, event.duration)
    const amount = Math.min(0.32, (event.gain ?? 0.2) * scale)
    if (event.timbre === 'guitar') {
      this.scheduleGuitar(ctx, when, event.frequency, duration, amount)
      return
    }
    this.scheduleSimple(ctx, when, event, duration, amount)
  }

  private scheduleSimple(ctx: AudioContext, when: number, event: ToneEvent, duration: number, amount: number) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const extras: AudioNode[] = []
    osc.type = event.timbre === 'triangle' ? 'triangle' : 'sine'
    osc.frequency.setValueAtTime(event.frequency, when)
    const peak = Math.max(0.0008, amount)
    const attack = 0.014
    const release = Math.min(0.08, duration * 0.28)
    gain.gain.setValueAtTime(0.0001, when)
    gain.gain.exponentialRampToValueAtTime(peak, when + attack)
    gain.gain.setValueAtTime(peak, when + Math.max(attack, duration - release))
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration)
    osc.connect(gain)
    if (event.timbre === 'triangle') {
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(3200, when)
      filter.Q.setValueAtTime(0.7, when)
      gain.connect(filter)
      if (this.master) filter.connect(this.master)
      extras.push(filter)
    } else if (this.master) {
      gain.connect(this.master)
    }
    osc.start(when)
    osc.stop(when + duration + 0.03)
    this.live.push({ source: osc, gain, extras })
  }

  private scheduleGuitar(ctx: AudioContext, when: number, frequency: number, duration: number, amount: number) {
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(Math.min(5200, frequency * 14), when)
    filter.frequency.exponentialRampToValueAtTime(Math.max(700, frequency * 3.2), when + duration)
    filter.Q.setValueAtTime(0.8, when)
    if (this.master) filter.connect(this.master)

    GUITAR_PARTIALS.forEach((partial, index) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      const partialDuration = duration * (index === 0 ? 1 : Math.max(0.28, 1 - index * 0.13))
      osc.type = 'sine'
      osc.frequency.setValueAtTime(frequency * (index + 1), when)
      const peak = Math.max(0.0008, amount * partial)
      gain.gain.setValueAtTime(0.0001, when)
      gain.gain.exponentialRampToValueAtTime(peak, when + 0.006)
      gain.gain.exponentialRampToValueAtTime(0.0001, when + partialDuration)
      osc.connect(gain)
      gain.connect(filter)
      osc.start(when)
      osc.stop(when + partialDuration + 0.03)
      this.live.push({ source: osc, gain, extras: index === 0 ? [filter] : [] })
    })

    const noise = ctx.createBufferSource()
    const noiseGain = ctx.createGain()
    const noiseFilter = ctx.createBiquadFilter()
    noise.buffer = pluckNoise(ctx)
    noiseFilter.type = 'bandpass'
    noiseFilter.frequency.setValueAtTime(Math.min(3800, frequency * 8), when)
    noiseFilter.Q.setValueAtTime(0.9, when)
    noiseGain.gain.setValueAtTime(Math.max(0.0008, amount * 0.18), when)
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.028)
    noise.connect(noiseFilter)
    noiseFilter.connect(noiseGain)
    noiseGain.connect(filter)
    noise.start(when)
    noise.stop(when + 0.04)
    this.live.push({ source: noise, gain: noiseGain, extras: [noiseFilter] })
  }

  private ensure(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext()
      this.master = this.ctx.createGain()
      this.master.gain.value = this.volume
      this.compressor = this.ctx.createDynamicsCompressor()
      this.compressor.threshold.value = -18
      this.compressor.knee.value = 10
      this.compressor.ratio.value = 3.2
      this.compressor.attack.value = 0.004
      this.compressor.release.value = 0.16
      this.master.connect(this.compressor)
      this.compressor.connect(this.ctx.destination)
    }
    return this.ctx
  }
}

function pluckNoise(ctx: AudioContext): AudioBuffer {
  const length = Math.max(32, Math.floor(ctx.sampleRate * 0.04))
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let index = 0; index < data.length; index += 1) {
    data[index] = (Math.random() * 2 - 1) * (1 - index / data.length)
  }
  return buffer
}

let bench: ToneBench | null = null

export function getToneBench(): ToneBench {
  bench ??= new ToneBench()
  return bench
}

export function toneEvents(
  frequencies: number[],
  timbre: Timbre,
  duration: number,
  gap: number,
  together = false,
  timbres?: Timbre[],
  durations?: readonly number[],
): ToneEvent[] {
  let delay = 0
  return frequencies.map((frequency, index) => {
    const noteDuration = durations?.[index] ?? duration
    const event = {
      frequency,
      timbre: timbres?.[index] ?? timbre,
      duration: noteDuration,
      delay: together ? 0 : delay,
      gain: 0.22,
    }
    delay += noteDuration + gap
    return event
  })
}
