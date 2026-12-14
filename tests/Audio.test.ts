import { expect, test } from 'bun:test'
import { readdirSync } from 'node:fs'
import {
  AmbientDirector,
  ambientBed,
  canWhisper,
  cooldown,
  heartbeatLevel,
  loopRegion,
  pickStinger,
  sampleNames,
  trimOffset,
} from '../src/core/AudioCues'
import { combatRooms } from '../src/world/LevelTypes'

test('the preload list covers the public MP3s exactly once, including the shared arc', () => {
  const files = readdirSync(new URL('../public/sound/', import.meta.url)).filter((file) => file.endsWith('.mp3'))
  expect(sampleNames.size).toBe(18)
  expect([...sampleNames].map((name) => name + '.mp3').sort()).toEqual(files.sort())
})

test('trim uses the earliest transient across channels and leaves four milliseconds of attack', () => {
  for (const rate of [44100, 48000]) {
    const left = new Float32Array(rate)
    const right = new Float32Array(rate)
    left[20] = 0.015
    left[rate / 2] = 0.4
    right[rate / 4] = -0.016
    expect(trimOffset([left, right], rate)).toBeCloseTo(0.246, 6)
    expect(trimOffset([right, left], rate)).toBeCloseTo(0.246, 6)
  }
})

test('trim leaves silent, sub-threshold and immediate attacks at the beginning', () => {
  expect(trimOffset([new Float32Array(100)], 1000)).toBe(0)
  expect(trimOffset([new Float32Array(100).fill(-0.014)], 1000)).toBe(0)
  expect(trimOffset([Float32Array.of(0, 0, 0.5)], 1000)).toBe(0)
})

test('ambient loops bypass the recorded fade and wrap into the next sample of each channel', () => {
  const left = new Float32Array(30000)
  const right = new Float32Array(30000)
  left.fill(0.4, 250, 4000)
  right.fill(-0.3, 250, 4000)
  const { loopStart, loopEnd } = loopRegion([left, right], 1000, 0.25, true)
  expect(loopStart).toBe(3.25)
  expect(loopEnd).toBe(26.5)
  for (const channel of [left, right]) {
    expect(channel[loopEnd * 1000 - 1]).toBeCloseTo(channel[loopStart * 1000]!, 5)
  }
})

test('only a live quarantine or hull stress takes precedence over the local bed', () => {
  for (const kind of combatRooms) {
    const local = kind === 'reactor_walkway' ? 'reactor_hum' : 'hull_engineering'
    expect(ambientBed(kind, 'patrol', false)).toBe(local)
    expect(ambientBed(kind, 'blackout', false)).toBe(local)
    expect(ambientBed(kind, 'breathing_room', false)).toBe(local)
    expect(ambientBed(kind, 'quarantine', true)).toBe('quarantine_tension')
    expect(ambientBed(kind, 'quarantine', false)).toBe(local)
    expect(ambientBed(kind, 'hull_stress', false)).toBe('quarantine_tension')
  }
})

test('the director waits for long clips and prefers another available stinger after cooldown', () => {
  expect([cooldown('stinger', 0), cooldown('stinger', 1)]).toEqual([14, 28])
  expect([cooldown('whisper', 0), cooldown('whisper', 1)]).toEqual([35, 60])
  const director = new AmbientDirector(() => 0)
  const ready = new Set(['distant_tram'])
  const tick = (dt: number, busy = false) => director.stinger(dt, 'cargo_bay', 'patrol', busy, ready)
  expect(tick(13)).toBeUndefined()
  expect(tick(1)).toBe('distant_tram')
  expect(tick(19, true)).toBeUndefined()
  ready.add('pipe_bang_1')
  expect(tick(0)).toBe('pipe_bang_1')
  expect(tick(13)).toBeUndefined()
  expect(tick(1)).toBe('distant_tram')
})

test('the director respects sector restrictions, available clips and extra arc weight', () => {
  const tram = new Set(['distant_tram'])
  for (const kind of combatRooms) {
    const allowed = kind === 'engineering_corridor' || kind === 'cargo_bay'
    expect(pickStinger(kind, 'patrol', undefined, tram, 0)).toBe(allowed ? 'distant_tram' : undefined)
    expect(pickStinger(kind, 'breathing_room', 'electric_arc', sampleNames, 0)).toBe('pipe_bang_1')
    expect(pickStinger(kind, 'breathing_room', 'pipe_bang_1', sampleNames, 0)).toBe('electric_arc')
  }
  const scream = new Set(['distant_scream'])
  expect(pickStinger('med_ward', 'breathing_room', undefined, scream, 0)).toBeUndefined()
  expect(pickStinger('med_ward', 'blackout', undefined, scream, 0)).toBe('distant_scream')
  expect(pickStinger('med_ward', 'patrol', undefined, sampleNames, 0.72)).toBe('distant_scream')
  expect(pickStinger('med_ward', 'blackout', undefined, sampleNames, 0.72)).toBe('electric_arc')
  expect(pickStinger('reactor_walkway', 'patrol', undefined, sampleNames, 0.72)).toBe('electric_arc')
})

test('the arboretum keeps the quiet hull bed and excludes screams and electrical arcs', () => {
  for (const scenario of ['breathing_room', 'quarantine', 'blackout', 'hull_stress'] as const) {
    expect(ambientBed('arboretum', scenario, true)).toBe('hull_engineering')
    const harsh = new Set(['distant_scream', 'electric_arc'])
    expect(pickStinger('arboretum', scenario, undefined, harsh, 0)).toBeUndefined()
    expect(pickStinger('arboretum', scenario, undefined, sampleNames, 0.99)).toBe('pipe_bang_1')
    expect(pickStinger('arboretum', scenario, 'pipe_bang_1', sampleNames, 0)).toBe('pipe_bang_1')
    expect(pickStinger('arboretum', scenario, 'pipe_bang_1', harsh, 0)).toBeUndefined()
    expect(pickStinger('arboretum', scenario, 'electric_arc', harsh, 0)).toBeUndefined()
  }
})

test('a sole eligible pipe bang can recur after its full cooldown, never while playing', () => {
  const director = new AmbientDirector(() => 0)
  const tick = (dt: number, playing = false) =>
    director.stinger(dt, 'arboretum', 'breathing_room', playing, sampleNames)
  expect(tick(14)).toBe('pipe_bang_1')
  expect(tick(13)).toBeUndefined()
  expect(tick(1, true)).toBeUndefined()
  expect(tick(0)).toBe('pipe_bang_1')
  expect(tick(13)).toBeUndefined()
  expect(tick(1)).toBe('pipe_bang_1')
})

test('whispers wait for both the cooldown and a living, eligible listener', () => {
  const director = new AmbientDirector(() => 0)
  expect(director.whisper(34, canWhisper(10, 'blackout'))).toBe(false)
  expect(director.whisper(1, canWhisper(45, 'patrol'))).toBe(false)
  expect(director.whisper(0, canWhisper(44, 'patrol'))).toBe(true)
  expect(director.whisper(34, canWhisper(100, 'breathing_room'))).toBe(false)
  expect(director.whisper(1, canWhisper(100, 'breathing_room'))).toBe(true)
  expect(director.whisper(35, canWhisper(0, 'blackout'))).toBe(false)
  expect(director.whisper(0, canWhisper(100, 'blackout'))).toBe(true)
})

test('heartbeat gets louder at or below 55 HP and stops at death or recovery', () => {
  expect(heartbeatLevel(0)).toBe(0)
  expect(heartbeatLevel(1)).toBeGreaterThan(heartbeatLevel(25))
  expect(heartbeatLevel(25)).toBeGreaterThan(heartbeatLevel(50))
  expect(heartbeatLevel(50)).toBeGreaterThan(2.2)
  expect(heartbeatLevel(55)).toBeGreaterThan(0)
  expect(heartbeatLevel(56)).toBe(0)
  expect(heartbeatLevel(100)).toBe(0)
})
