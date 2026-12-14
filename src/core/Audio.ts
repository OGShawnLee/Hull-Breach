/// <reference types="vite/client" />
import { Vector3, type Camera } from 'three'
import type { Player } from '../game/Player'
import type { WorldStream } from '../world/WorldStream'
import {
  AmbientDirector,
  ambientBed,
  beds,
  canPlayStinger,
  canWhisper,
  effects,
  heartbeatLevel,
  loopRegion,
  sampleNames,
  trimOffset,
  type Bed,
  type Stinger,
} from './AudioCues'
import type { EventBus } from './EventBus'

interface Clip {
  buffer: AudioBuffer
  offset: number
  loop?: { loopStart: number; loopEnd: number }
}

interface Voice {
  source: AudioBufferSourceNode
  gain: AudioParam
  releasing?: boolean
}

const crossfade = 1.8

function fade(gain: AudioParam, target: number, now: number, seconds: number) {
  const current = gain.value
  gain.cancelScheduledValues(now)
  gain.setValueAtTime(current, now)
  gain.linearRampToValueAtTime(target, now + seconds)
}

function release(voice: Voice, seconds: number) {
  if (voice.releasing) return
  voice.releasing = true
  const now = voice.source.context.currentTime
  fade(voice.gain, 0, now, seconds)
  voice.source.stop(now + seconds)
}

function position(node: AudioListener | PannerNode, x: number, y: number, z: number) {
  if (node.positionX) {
    node.positionX.value = x
    node.positionY.value = y
    node.positionZ.value = z
  } else node.setPosition?.(x, y, z)
}

/** One context and sample cache per session. Only the playing frame advances the director. */
export class ShipAudio {
  private ctx?: AudioContext
  private master!: GainNode
  private sfx!: GainNode
  private ambience!: GainNode
  private stingers!: GainNode
  private helmet!: GainNode
  private drones!: GainNode
  private noise!: AudioBuffer
  private readonly clips = new Map<string, Clip>()
  private readonly voices = new Map<AudioScheduledSourceNode, AudioParam>()
  private readonly forward = new Vector3()
  private readonly up = new Vector3()
  private director = new AmbientDirector()
  private bed?: Voice & { name: Bed }
  private heartbeat?: Voice
  private pulseLevel = 0
  private stinger?: Voice & { name: Stinger }
  private whisper?: Voice
  private nextScreech = 0
  private suspendTimer?: number
  private paused = true
  private enabled = true

  constructor(bus: EventBus) {
    const effect = (cue: keyof typeof effects, synth: () => void) => {
      bus.on(cue, () => {
        if (!this.ctx || this.paused || !this.enabled) return
        const now = this.ctx.currentTime
        if (cue === 'screech') {
          if (now < this.nextScreech) return
          this.nextScreech = now + 0.18
        }
        const [name, level, jitter] = effects[cue]
        const clip = this.clips.get(name)
        if (!clip) return synth()
        const rate = jitter ? 1 + (Math.random() * 2 - 1) * jitter : 1
        this.playEffect(clip, level, rate, cue === 'shot')
      })
    }

    bus.on('fuse', () => {
      this.hiss(6400, 0.24, 0.34)
      this.tone(960, 66, 0.17, 0.18, 'sawtooth')
      this.hiss(2500, 0.18, 0.13)
    })
    bus.on('console', () => {
      this.tone(740, 740, 0.09, 0.12, 'sine')
      this.tone(1109, 1109, 0.32, 0.11, 'sine', 0.082)
    })
    effect('arc', () => {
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
    effect('bulkhead', () => {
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
    effect('stasisCast', () => {
      this.tone(235, 1490, 0.3, 0.17, 'triangle')
      this.hiss(2350, 0.32, 0.2)
    })
    effect('stasisHit', () => {
      this.tone(370, 49, 1.28, 0.25, 'triangle')
      this.tone(122, 40, 4.9, 0.37)
      this.tone(125, 42, 4.9, 0.22)
    })
    effect('stomp', () => {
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
    effect('shot', () => {
      this.tone(1120, 68, 0.28, 0.245, 'sawtooth')
      this.tone(136, 39, 0.36, 0.47)
      this.hiss(3700, 0.19, 0.41)
    })
    effect('click', () => {
      this.hiss(5500, 0.052, 0.32)
      this.tone(1230, 580, 0.085, 0.08, 'triangle', 0.05)
    })
    bus.on('step', () => {
      this.tone(139, 47, 0.156, 0.21, 'triangle')
      this.hiss(730, 0.156, 0.21)
      this.tone(1028, 906, 0.212, 0.021)
    })
    effect('screech', () => {
      const f = 340 + Math.random() * 170
      this.tone(f, 89, 0.82, 0.13, 'sawtooth')
      this.tone(f * 1.084, 212, 0.56, 0.064, 'sawtooth')
      this.hiss(1530, 0.68, 0.17)
    })
    effect('sever', () => {
      this.hiss(693, 0.34, 0.75)
      this.tone(184, 38, 0.25, 0.43, 'triangle')
      this.hiss(3917, 0.095, 0.24)
    })
    bus.on('hurt', () => {
      this.hiss(385, 0.41, 0.64)
      this.tone(148, 31, 0.52, 0.46)
    })
    bus.on('impact', () => this.hiss(2430, 0.145, 0.098))
    effect('reload', () => {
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
    limiter.threshold.value = -5
    limiter.knee.value = 3
    limiter.ratio.value = 16
    limiter.connect(ctx.destination)
    this.master = this.level(limiter, 0)
    this.sfx = this.level(this.master, 0.85)
    this.ambience = this.level(this.master, 0.26)
    this.stingers = this.level(this.master, 0.42)
    this.helmet = this.level(this.master, 1)
    this.drones = this.level(this.ambience, 1)
    for (const name of sampleNames) void this.load(ctx, name)

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const samples = this.noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = 2 * Math.random() - 1
    for (const frequency of [42, 42.47, 63, 84.2, 126.6]) {
      const drone = ctx.createOscillator()
      drone.frequency.value = frequency
      drone.connect(this.level(this.drones, (frequency < 50 ? 0.087 : 0.022) / this.ambience.gain.value))
      drone.start()
    }
    const air = ctx.createBufferSource()
    air.buffer = this.noise
    air.loop = true
    const low = ctx.createBiquadFilter()
    low.frequency.value = 210
    air.connect(low).connect(this.level(this.drones, 0.19 / this.ambience.gain.value))
    air.start()
  }

  private level(output: AudioNode, value: number) {
    const node = this.ctx!.createGain()
    node.gain.value = value
    node.connect(output)
    return node
  }

  private async load(ctx: AudioContext, name: string) {
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}sound/${name}.mp3`)
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const buffer = await ctx.decodeAudioData(await response.arrayBuffer())
      const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i))
      const offset = trimOffset(channels, buffer.sampleRate)
      const bed = name in beds
      const loop = bed || name === 'heartbeat_breath'
        ? loopRegion(channels, buffer.sampleRate, offset, bed)
        : undefined
      this.clips.set(name, { buffer, offset, loop })
    } catch (error) {
      // A failed asset should never silence the other cues or prevent play.
      console.warn(`Unable to load sound/${name}.mp3`, error)
    }
  }

  reset() {
    if (!this.ctx) return
    const now = this.ctx.currentTime
    for (const [source, gain] of this.voices) {
      if (this.ctx.state === 'running') {
        fade(gain, 0, now, 0.015)
        source.stop(now + 0.015)
      } else {
        source.stop()
        source.disconnect()
      }
    }
    this.voices.clear()
    this.bed = undefined
    this.stinger = undefined
    this.heartbeat = undefined
    this.whisper = undefined
    this.pulseLevel = 0
    this.nextScreech = 0
    this.director = new AmbientDirector()
    this.drones.gain.cancelScheduledValues(now)
    this.drones.gain.setValueAtTime(1, now)
    this.ambience.gain.cancelScheduledValues(now)
    this.ambience.gain.setValueAtTime(0.26, now)
  }

  start() {
    if (!this.ctx) this.setup()
    window.clearTimeout(this.suspendTimer)
    this.paused = false
    void this.ctx!.resume()
    this.volume(this.enabled)
  }

  volume(enabled: boolean) {
    this.enabled = enabled
    if (this.ctx) fade(this.master.gain, enabled && !this.paused ? 0.56 : 0, this.ctx.currentTime, 0.035)
  }

  pause() {
    if (!this.ctx || this.paused) return
    this.paused = true
    this.stopHeartbeat(0.035)
    this.volume(this.enabled)
    // Let the audio clock render the release before freezing it. A fast resume cancels the timer.
    this.suspendTimer = window.setTimeout(() => void this.ctx!.suspend(), 55)
  }

  private track(source: AudioScheduledSourceNode, gain: AudioParam) {
    this.voices.set(source, gain)
    source.onended = () => {
      source.disconnect()
      this.voices.delete(source)
      if (source === this.stinger?.source) this.stinger = undefined
      if (source === this.whisper?.source) this.whisper = undefined
    }
  }

  private play(clip: Clip, output: AudioNode, level: number, rate = 1): Voice {
    const ctx = this.ctx!
    const source = ctx.createBufferSource()
    source.buffer = clip.buffer
    source.playbackRate.value = rate
    if (clip.loop) {
      source.loop = true
      source.loopStart = clip.loop.loopStart
      source.loopEnd = clip.loop.loopEnd
    }
    const gain = this.level(output, 0)
    source.connect(gain)
    this.track(source, gain.gain)
    const now = ctx.currentTime
    if (level) fade(gain.gain, level, now, 0.002)
    source.start(now, clip.offset)
    return { source, gain: gain.gain }
  }

  private playEffect(clip: Clip, level: number, rate: number, shot: boolean) {
    const now = this.ctx!.currentTime
    const { source, gain } = this.play(clip, this.sfx, level, rate)
    if (!shot) return
    // stop() uses the audio clock, so even a pitched-down shot cannot outlast 480 ms.
    const duration = Math.min(0.48, (clip.buffer.duration - clip.offset) / rate)
    gain.setValueAtTime(level, now + Math.max(0, duration - 0.11))
    gain.exponentialRampToValueAtTime(0.0001, now + duration)
    source.stop(now + duration)
  }

  update(dt: number, camera: Camera, world: WorldStream, player: Player) {
    if (!this.ctx || this.paused) return
    this.listen(camera)
    const { level, enemies } = world.active
    const { kind, scenario } = level
    const quarantine = scenario === 'quarantine' && enemies.some((enemy) => !enemy.dead)
    this.setBed(ambientBed(kind, scenario, quarantine))
    this.setHeartbeat(heartbeatLevel(player.hp))
    // A tram or whisper can outlast a sector transition or a heal.
    if (this.stinger && !canPlayStinger(this.stinger.name, kind, scenario)) release(this.stinger, 0.35)
    const eligible = canWhisper(player.hp, scenario)
    if (this.whisper && !eligible) release(this.whisper, 0.2)
    if (!this.enabled || player.hp <= 0) return

    const name = this.director.stinger(dt, kind, scenario, !!this.stinger, this.clips)
    if (name) this.playStinger(name, player.position)
    const whisper = this.clips.get('whisper_1')
    if (whisper && this.director.whisper(dt, eligible && !this.whisper)) {
      const pan = this.ctx.createStereoPanner()
      pan.pan.value = Math.random() < 0.5 ? -0.85 : 0.85
      pan.connect(this.helmet)
      this.whisper = this.play(whisper, pan, 0.24)
    }
  }

  private listen(camera: Camera) {
    const listener = this.ctx!.listener
    const { x, y, z } = camera.position
    position(listener, x, y, z)
    const f = this.forward.set(0, 0, -1).applyQuaternion(camera.quaternion)
    const u = this.up.set(0, 1, 0).applyQuaternion(camera.quaternion)
    if (listener.forwardX && listener.upX) {
      listener.forwardX.value = f.x
      listener.forwardY.value = f.y
      listener.forwardZ.value = f.z
      listener.upX.value = u.x
      listener.upY.value = u.y
      listener.upZ.value = u.z
    } else listener.setOrientation?.(f.x, f.y, f.z, u.x, u.y, u.z)
  }

  private setBed(wanted: Bed) {
    const name = this.clips.has(wanted) ? wanted : 'hull_engineering'
    if (this.bed?.name === name) return
    const clip = this.clips.get(name)
    if (!clip && !this.bed) return
    const now = this.ctx!.currentTime
    if (this.bed) release(this.bed, crossfade)
    if (!clip) {
      this.bed = undefined
      fade(this.drones.gain, 1, now, crossfade)
      return
    }
    if (!this.bed) fade(this.drones.gain, 0, now, crossfade)
    this.bed = { ...this.play(clip, this.ambience, 0), name }
    fade(this.bed.gain, beds[name], now, crossfade)
  }

  private setHeartbeat(level: number) {
    if (level === this.pulseLevel) return
    if (!level) return this.stopHeartbeat(0.55)
    const clip = this.clips.get('heartbeat_breath')
    if (!clip) return
    const now = this.ctx!.currentTime
    this.heartbeat ??= this.play(clip, this.helmet, 0)
    fade(this.heartbeat.gain, level, now, 0.4)
    // Duck the ship ambience slightly so the in-helmet pulse and breathing take the foreground.
    fade(this.ambience.gain, 0.26 * (1 - 0.55 * Math.min(1, level / 5)), now, 0.4)
    this.pulseLevel = level
  }

  private stopHeartbeat(seconds: number) {
    if (!this.heartbeat) return
    const now = this.ctx!.currentTime
    release(this.heartbeat, seconds)
    fade(this.ambience.gain, 0.26, now, seconds)
    this.heartbeat = undefined
    this.pulseLevel = 0
  }

  private playStinger(name: Stinger, player: Vector3) {
    const ctx = this.ctx!
    const pan = ctx.createPanner()
    pan.panningModel = 'HRTF'
    pan.refDistance = 8
    pan.rolloffFactor = 0.7
    const distance = 8 + Math.random() * 12
    const angle = Math.random() * 2 * Math.PI
    const dy = (Math.random() - 0.5) * 0.7 * distance
    const radius = Math.sqrt(distance * distance - dy * dy)
    position(pan, player.x + radius * Math.cos(angle), player.y + dy, player.z + radius * Math.sin(angle))
    pan.connect(this.stingers)
    let output: AudioNode = pan
    if (name === 'distant_tram') {
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 650
      filter.connect(pan)
      output = filter
    }
    this.stinger = { ...this.play(this.clips.get(name)!, output, name === 'distant_tram' ? 2 : 1), name }
  }

  private envelope(at: number, duration: number, volume: number) {
    const gain = this.ctx!.createGain()
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(volume, at + 0.007)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration)
    gain.connect(this.sfx)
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
    if (!this.ctx || this.paused || !this.enabled) return
    const ctx = this.ctx,
      at = ctx.currentTime + delay
    const osc = ctx.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(start, at)
    osc.frequency.exponentialRampToValueAtTime(end, at + duration)
    const envelope = this.envelope(at, duration, level)
    osc.connect(envelope)
    this.track(osc, envelope.gain)
    osc.start(at)
    osc.stop(at + duration)
  }

  private hiss(frequency: number, duration: number, level: number) {
    if (!this.ctx || this.paused || !this.enabled) return
    const ctx = this.ctx,
      at = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = frequency
    filter.Q.value = 0.75
    const envelope = this.envelope(at, duration, level)
    src.connect(filter).connect(envelope)
    this.track(src, envelope.gain)
    src.start(at)
    src.stop(at + duration)
  }
}
