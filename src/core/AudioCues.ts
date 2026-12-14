import type { Archetype, Scenario } from '../world/LevelTypes'
import type { Events } from './EventBus'

// Per-clip levels account for the very different recorded peaks, especially the quiet sever.
export const effects = {
  shot: ['cutter_fire', 1, 0.05],
  click: ['cutter_rotate', 0.9, 0.03],
  reload: ['reload', 1.1, 0],
  sever: ['limb_sever', 5, 0.06],
  screech: ['enemy_screech', 1.35, 0.08],
  stasisCast: ['stasis_cast', 0.8, 0],
  stasisHit: ['stasis_hit', 0.65, 0],
  stomp: ['stomp_crate', 1.15, 0.05],
  bulkhead: ['bulkhead_door', 0.75, 0],
  arc: ['electric_arc', 1, 0],
} as const satisfies Partial<Record<keyof Events, [file: string, gain: number, jitter: number]>>

export const beds = { hull_engineering: 1, reactor_hum: 0.52, quarantine_tension: 0.78 }
export type Bed = keyof typeof beds
const stingers = ['pipe_bang_1', 'electric_arc', 'distant_tram', 'distant_scream'] as const
export type Stinger = (typeof stingers)[number]

// The arc belongs to two buses but only needs one fetch and decode.
export const sampleNames = new Set([
  ...Object.values(effects).map(([file]) => file),
  ...Object.keys(beds),
  ...stingers,
  'whisper_1',
  'heartbeat_breath',
])

/** Seconds to skip. Preserve the attack on either stereo channel and leave quiet files intact. */
export function trimOffset(channels: readonly Float32Array[], sampleRate: number) {
  let first = Infinity
  for (const samples of channels) {
    const end = Math.min(first, samples.length)
    for (let i = 0; i < end; i++) {
      if (Math.abs(samples[i]!) > 0.015) {
        first = i
        break
      }
    }
  }
  return first === Infinity ? 0 : Math.max(0, first / sampleRate - 0.004)
}

/** Blend into the head once at decode time. On wrap, continue just past the blended samples. */
export function loopRegion(channels: readonly Float32Array[], rate: number, offset: number, bed: boolean) {
  const first = Math.round(offset * rate)
  const length = channels[0]!.length
  // Bypass the long baked-in fade-outs on the 30 s beds. Keep the breathing rhythm intact.
  const end = bed ? length - Math.min(Math.round(3.5 * rate), Math.floor((length - first) / 4)) : length
  const overlap = Math.min(Math.round((bed ? 3 : 0.02) * rate), Math.floor((end - first) / 2))
  for (let i = 0; i < overlap; i++) {
    const angle = (Math.PI / 2) * (i / overlap)
    const tail = Math.cos(angle)
    const head = Math.sin(angle)
    for (const samples of channels) {
      const j = end - overlap + i
      samples[j] = samples[j]! * tail + samples[first + i]! * head
    }
  }
  return { loopStart: (first + overlap) / rate, loopEnd: end / rate }
}

export function ambientBed(kind: Archetype, scenario: Scenario, quarantineActive: boolean): Bed {
  if (kind === 'arboretum') return 'hull_engineering'
  if (scenario === 'hull_stress' || (scenario === 'quarantine' && quarantineActive)) return 'quarantine_tension'
  return kind === 'reactor_walkway' ? 'reactor_hum' : 'hull_engineering'
}

export function heartbeatLevel(hp: number) {
  return hp > 0 && hp <= 55 ? 2.2 + 3.6 * (1 - hp / 55) : 0
}

export function canWhisper(hp: number, scenario: Scenario) {
  return hp > 0 && (hp < 45 || scenario === 'blackout' || scenario === 'breathing_room')
}

export function canPlayStinger(name: Stinger, kind: Archetype, scenario: Scenario) {
  if (kind === 'arboretum') return name === 'pipe_bang_1'
  if (name === 'distant_tram') return kind === 'engineering_corridor' || kind === 'cargo_bay'
  if (name === 'distant_scream') return scenario !== 'breathing_room'
  return true
}

export function cooldown(cue: 'stinger' | 'whisper', roll: number) {
  return cue === 'stinger' ? 14 + 14 * roll : 35 + 25 * roll
}

export function pickStinger(
  kind: Archetype,
  scenario: Scenario,
  previous: Stinger | undefined,
  ready: { has(name: Stinger): boolean },
  roll: number
) {
  const choices: Stinger[] = []
  let repeat: Stinger | undefined
  for (const name of stingers) {
    if (!ready.has(name) || !canPlayStinger(name, kind, scenario)) continue
    if (name === previous) {
      repeat = name
      continue
    }
    if (name === 'electric_arc' && (kind === 'reactor_walkway' || scenario === 'blackout')) {
      choices.push(name, name)
    }
    choices.push(name)
  }
  return choices.length ? choices[Math.floor(roll * choices.length)] : repeat
}

/** Counts playing time only. An expired timer waits for eligibility, including the previous tram's tail. */
export class AmbientDirector {
  private stingerIn: number
  private whisperIn: number
  private previous?: Stinger

  constructor(private readonly random = Math.random) {
    this.stingerIn = cooldown('stinger', random())
    this.whisperIn = cooldown('whisper', random())
  }

  stinger(
    dt: number,
    kind: Archetype,
    scenario: Scenario,
    playing: boolean,
    ready: { has(name: Stinger): boolean }
  ) {
    this.stingerIn -= dt
    if (this.stingerIn > 0 || playing) return
    const name = pickStinger(kind, scenario, this.previous, ready, this.random())
    if (name) {
      this.previous = name
      this.stingerIn = cooldown('stinger', this.random())
    }
    return name
  }

  whisper(dt: number, eligible: boolean) {
    this.whisperIn -= dt
    if (this.whisperIn > 0 || !eligible) return false
    this.whisperIn = cooldown('whisper', this.random())
    return true
  }
}
