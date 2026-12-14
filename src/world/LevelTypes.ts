export type Point = readonly [x: number, z: number]

export interface Crate {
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
  supplyDensity: number
  supplyDrops: readonly [PickupKind, ...PickupKind[]]
  enemies: readonly Spawn[]
}

export function exitZ(level: Level) {
  return level.entryZ - level.bays * level.bayLength
}
