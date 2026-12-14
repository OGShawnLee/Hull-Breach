import type { EventBus } from './EventBus'

/** All sounds originate from oscillators or a single generated white-noise buffer. */
export class ShipAudio {
  private ctx?: AudioContext
  private master!: GainNode
  private effects!: GainNode
  private noise!: AudioBuffer
  private enabled = true

  constructor(bus: EventBus) {
    bus.on('fuse', () => {
      this.hiss(6400, 0.24, 0.34)
      this.tone(960, 66, 0.17, 0.18, 'sawtooth')
      this.hiss(2500, 0.18, 0.13)
    })
    bus.on('console', () => {
      this.tone(740, 740, 0.09, 0.12, 'sine')
      this.tone(1109, 1109, 0.32, 0.11, 'sine', 0.082)
    })
    bus.on('arc', () => {
      this.hiss(3600, 0.32, 0.25)
      this.tone(130, 43, 0.36, 0.16, 'sawtooth')
    })
    bus.on('quarantine', () => {
      for (const delay of [0, 0.64, 1.28]) {
        this.tone(186, 310, 0.46, 0.17, 'sawtooth', delay)
        this.tone(189, 314, 0.46, 0.14, 'triangle', delay)
      }
    })
    bus.on('stress', () => {
      this.tone(77, 32, 3.6, 0.34, 'triangle')
      this.tone(92, 49, 2.9, 0.22, 'triangle', 0.26)
      this.hiss(510, 1.48, 0.09)
    })
    bus.on('bulkhead', () => {
      this.hiss(1400, 0.82, 0.23)
      this.tone(54, 140, 0.76, 0.25, 'triangle')
    })
    bus.on('seal', () => {
      this.hiss(470, 0.34, 0.25)
      this.tone(115, 27, 0.52, 0.5, 'triangle')
    })
    bus.on('holoOpen', () => {
      this.tone(204, 802, 0.39, 0.1, 'triangle')
      this.tone(103, 155, 0.85, 0.16)
      this.tone(108, 158, 0.85, 0.1)
    })
    bus.on('holoClose', () => this.tone(730, 138, 0.24, 0.1, 'triangle'))
    bus.on('cursor', () => this.tone(1390, 940, 0.059, 0.093))
    bus.on('useItem', () => {
      this.tone(580, 670, 0.21, 0.16)
      this.tone(921, 1270, 0.38, 0.12, 'sine', 0.07)
    })
    bus.on('inventoryFull', () => this.tone(143, 103, 0.23, 0.073, 'sawtooth'))
    bus.on('dry', () => {
      this.hiss(2850, 0.065, 0.21)
      this.tone(356, 182, 0.069, 0.08, 'triangle')
    })
    bus.on('stasisCast', () => {
      this.tone(235, 1490, 0.3, 0.17, 'triangle')
      this.hiss(2350, 0.32, 0.2)
    })
    bus.on('stasisHit', () => {
      this.tone(370, 49, 1.28, 0.25, 'triangle')
      this.tone(122, 40, 4.9, 0.37)
      this.tone(125, 42, 4.9, 0.22)
    })
    bus.on('stomp', () => {
      this.tone(147, 28, 0.48, 0.73)
      this.tone(770, 188, 0.38, 0.19, 'triangle')
      this.hiss(540, 0.29, 0.84)
    })
    bus.on('shatter', () => {
      this.hiss(2700, 0.48, 0.63)
      this.tone(880, 621, 0.21, 0.12, 'triangle', 0.08)
    })
    bus.on('collect', () => {
      this.tone(730, 988, 0.13, 0.17)
      this.tone(1490, 1760, 0.19, 0.13, 'sine', 0.068)
    })
    bus.on('shot', () => {
      this.tone(1120, 68, 0.28, 0.245, 'sawtooth')
      this.tone(136, 39, 0.36, 0.47)
      this.hiss(3700, 0.19, 0.41)
    })
    bus.on('click', () => {
      this.hiss(5500, 0.052, 0.32)
      this.tone(1230, 580, 0.085, 0.08, 'triangle', 0.05)
    })
    bus.on('step', () => {
      this.tone(139, 47, 0.156, 0.21, 'triangle')
      this.hiss(730, 0.156, 0.21)
      this.tone(1028, 906, 0.212, 0.021)
    })
    bus.on('screech', () => {
      const f = 340 + Math.random() * 170
      this.tone(f, 89, 0.82, 0.13, 'sawtooth')
      this.tone(f * 1.084, 212, 0.56, 0.064, 'sawtooth')
      this.hiss(1530, 0.68, 0.17)
    })
    bus.on('sever', () => {
      this.hiss(693, 0.34, 0.75)
      this.tone(184, 38, 0.25, 0.43, 'triangle')
      this.hiss(3917, 0.095, 0.24)
    })
    bus.on('hurt', () => {
      this.hiss(385, 0.41, 0.64)
      this.tone(148, 31, 0.52, 0.46)
    })
    bus.on('impact', () => this.hiss(2430, 0.145, 0.098))
    bus.on('reload', () => {
      this.hiss(1750, 0.41, 0.29)
      this.tone(260, 620, 0.49, 0.065, 'triangle', 0.71)
    })
    bus.on('unlock', () => {
      this.tone(520, 520, 0.52, 0.12)
      this.tone(783, 783, 0.81, 0.12, 'sine', 0.19)
      this.hiss(317, 1.71, 0.5)
    })
  }

  private setup() {
    const ctx = (this.ctx = new AudioContext())
    const limiter = ctx.createDynamicsCompressor()
    limiter.connect(ctx.destination)
    this.master = ctx.createGain()
    this.master.gain.value = 0
    this.master.connect(limiter)
    this.reset()
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const samples = this.noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = 2 * Math.random() - 1
    for (const frequency of [42, 42.47, 63, 84.2, 126.6]) {
      const drone = ctx.createOscillator()
      drone.frequency.value = frequency
      const level = ctx.createGain()
      level.gain.value = frequency < 50 ? 0.087 : 0.022
      drone.connect(level).connect(this.master)
      drone.start()
    }
    const air = ctx.createBufferSource()
    air.buffer = this.noise
    air.loop = true
    const low = ctx.createBiquadFilter()
    low.frequency.value = 210
    const gain = ctx.createGain()
    gain.gain.value = 0.19
    air.connect(low).connect(gain).connect(this.master)
    air.start()
  }

  // Disconnect lingering one-shot envelopes on a fresh run. Leave the hull drones running.
  reset() {
    if (!this.ctx) return
    this.effects?.disconnect()
    this.effects = this.ctx.createGain()
    this.effects.connect(this.master)
  }

  start() {
    if (!this.ctx) this.setup()
    void this.ctx!.resume()
    this.volume(this.enabled)
  }

  volume(enabled: boolean) {
    this.enabled = enabled
    if (this.ctx) this.master.gain.setTargetAtTime(enabled ? 0.56 : 0, this.ctx.currentTime, 0.035)
  }

  pause() {
    if (this.ctx) void this.ctx.suspend()
  }

  private envelope(at: number, duration: number, volume: number) {
    const gain = this.ctx!.createGain()
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(volume, at + 0.007)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration)
    gain.connect(this.effects)
    return gain
  }

  private tone(
    start: number,
    end: number,
    duration: number,
    level: number,
    type: OscillatorType = 'sine',
    delay = 0
  ) {
    if (!this.ctx || !this.enabled) return
    const ctx = this.ctx,
      at = ctx.currentTime + delay
    const osc = ctx.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(start, at)
    osc.frequency.exponentialRampToValueAtTime(end, at + duration)
    osc.connect(this.envelope(at, duration, level))
    osc.start(at)
    osc.stop(at + duration)
  }

  private hiss(frequency: number, duration: number, level: number) {
    if (!this.ctx || !this.enabled) return
    const ctx = this.ctx,
      at = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = frequency
    filter.Q.value = 0.75
    src.connect(filter).connect(this.envelope(at, duration, level))
    src.start(at)
    src.stop(at + duration)
  }
}
