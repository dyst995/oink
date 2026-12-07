export type Timbre = 'sine' | 'triangle' | 'guitar'

export type ToneEvent = {
  frequency: number
  timbre: Timbre
  duration: number
  delay: number
  gain?: number
}

type Live = { source: OscillatorNode; gain: GainNode }

/**
 * Sustained tones for ear training. Frequencies are set on oscillators directly.
 * Nothing is pitched by changing a sample's playback rate.
 */
export class ToneBench {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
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
    const start = ctx.currentTime + 0.06
    const count = Math.max(1, events.length)
    let end = 0
    for (const event of events) {
      this.schedule(ctx, start + Math.max(0, event.delay), event, 0.85 / Math.sqrt(count))
      end = Math.max(end, event.delay + event.duration)
    }
    this.setSounding(events.length > 0)
    window.clearTimeout(this.timer)
    this.timer = window.setTimeout(() => this.setSounding(false), Math.max(200, (end + 0.25) * 1000))
  }

  stop() {
    window.clearTimeout(this.timer)
    this.setSounding(false)
    const now = this.ctx?.currentTime ?? 0
    for (const node of this.live) {
      try {
        node.source.stop(now)
      } catch {
        /* already stopped */
      }
      node.gain.disconnect()
    }
    this.live = []
  }

  private schedule(ctx: AudioContext, when: number, event: ToneEvent, scale: number) {
    const duration = Math.max(0.12, event.duration)
    const amount = Math.min(0.35, (event.gain ?? 0.2) * scale)
    const partials = event.timbre === 'guitar' ? [1, 0.55, 0.28, 0.14, 0.07] : [1]
    const type: OscillatorType = event.timbre === 'triangle' ? 'triangle' : 'sine'
    partials.forEach((partial, index) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(event.frequency * (event.timbre === 'guitar' ? index + 1 : 1), when)
      const peak = Math.max(0.0008, amount * partial)
      gain.gain.setValueAtTime(0.0001, when)
      gain.gain.exponentialRampToValueAtTime(peak, when + 0.02)
      gain.gain.setValueAtTime(peak, when + duration - 0.04)
      gain.gain.exponentialRampToValueAtTime(0.0001, when + duration)
      osc.connect(gain)
      if (this.master) gain.connect(this.master)
      osc.start(when)
      osc.stop(when + duration + 0.02)
      this.live.push({ source: osc, gain })
    })
  }

  private ensure(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext()
      this.master = this.ctx.createGain()
      this.master.gain.value = this.volume
      this.master.connect(this.ctx.destination)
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
): ToneEvent[] {
  return frequencies.map((frequency, index) => ({
    frequency,
    timbre: timbres?.[index] ?? timbre,
    duration,
    delay: together ? 0 : index * (duration + gap),
    gain: 0.22,
  }))
}
