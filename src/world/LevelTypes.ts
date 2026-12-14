export type Point = readonly [x: number, z: number]

export interface Crate {
  style?: 'stack' | 'bed' | 'pod' | 'openPod'
  center: Point
  size: readonly [width: number, height: number, depth: number]
}

export type PickupKind = 'plasma' | 'med' | 'stasis'

export interface Supply extends Crate {
  drop: PickupKind
}

export interface Spawn {
  at: Point
  wakeDistance: number
  speed: number
  drop: PickupKind
}

/** Deck coordinates are in metres. Bays run from the entrance towards -Z. */
export interface Level {
  ship: string
  deck: string
  width: number
  height: number
  entryZ: number
  bayLength: number
  bays: number
  emergencyBays: readonly number[]
  start: Point
  crates: readonly Crate[]
  /** Fraction of eligible cargo stacks with a breakable supply case, from 0 to 1. */
  bonusSupply?: Supply
  supplyDensity: number
  supplyDrops: readonly [PickupKind, ...PickupKind[]]
  enemies: readonly Spawn[]
}

export function exitZ(level: Level) {
  return level.entryZ - level.bays * level.bayLength
}

export const combatRooms = [
  'engineering_corridor',
  'cargo_bay',
  'med_ward',
  'maintenance_junction',
  'reactor_walkway',
] as const
export const archetypes = [...combatRooms, 'arboretum'] as const
export type Archetype = (typeof archetypes)[number]
export type Scenario = 'patrol' | 'blackout' | 'quarantine' | 'breathing_room' | 'hull_stress'
export type Ship = Pick<Level, 'ship' | 'deck'>
export const meridian: Ship = { ship: 'ASV MERIDIAN', deck: '07' }

/** End heights correspond to the minimum and maximum coordinates on the given axis. */
export type Surface = readonly [
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  yStart: number,
  yEnd: number,
  axis: 'x' | 'z'
]
export type Rail = readonly [x1: number, z1: number, x2: number, z2: number]
export interface Branch {
  side: -1 | 1
  bay: number
  depth: number
  doorZ: number
  windowZ?: number
}
export type Device = { at: Point; yaw: number } & (
  | { kind: 'console'; link: 'exit' | 'side' | 'power' }
  | { kind: 'fuse'; link: 'side' }
  | { kind: 'arc' }
)
export interface Room extends Level {
  id: number
  kind: Archetype
  scenario: Scenario
  alcove?: Branch
  sideRoom?: Branch
  surfaces?: readonly Surface[]
  rails: readonly Rail[]
  devices: readonly Device[]
  rimSide?: 1 | -1
}

export const socket = { halfWidth: 1.7, height: 3.02, thickness: 0.36 }
export const sectorLabel = (id: number) => 'SEC ' + String(id).padStart(2, '0')
