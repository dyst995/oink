import { pluckBuffer } from '../../../audio/pluck.ts'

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
    const ring = Math.max(duration + 0.35, 0.7)
    const source = ctx.createBufferSource()
    const gain = ctx.createGain()
    const body = ctx.createBiquadFilter()
    const air = ctx.createBiquadFilter()
    source.buffer = pluckBuffer(ctx, frequency, ring)
    body.type = 'peaking'
    body.frequency.setValueAtTime(frequency < 180 ? 140 : 210, when)
    body.Q.setValueAtTime(1.1, when)
    body.gain.setValueAtTime(3.2, when)
    air.type = 'lowpass'
    air.frequency.setValueAtTime(Math.min(6200, frequency * 16), when)
    air.frequency.exponentialRampToValueAtTime(Math.max(900, frequency * 4.2), when + ring)
    air.Q.setValueAtTime(0.7, when)
    const peak = Math.max(0.0008, amount * 1.35)
    gain.gain.setValueAtTime(0.0001, when)
    gain.gain.exponentialRampToValueAtTime(peak, when + 0.004)
    gain.gain.setValueAtTime(peak, when + Math.max(0.05, duration * 0.72))
    gain.gain.exponentialRampToValueAtTime(0.0001, when + ring)
    source.connect(body)
    body.connect(air)
    air.connect(gain)
    if (this.master) gain.connect(this.master)
    source.start(when)
    source.stop(when + ring + 0.02)
    this.live.push({ source, gain, extras: [body, air] })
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
