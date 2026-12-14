import { describe, expect, test } from 'bun:test'
import { Vector3 } from 'three'
import { crateBounds, floorHeight, isPerimeter, roomBounds, slide, clearance } from '../src/physics/Collision'
import { ShipGenerator } from '../src/world/ShipGenerator'
import { exitZ, type Surface } from '../src/world/LevelTypes'
import { generateSupplies } from '../src/world/Supplies'

function deck(seed: number, count = 5) {
  const gen = new ShipGenerator(seed)
  return Array.from({ length: count }, () => gen.next())
}

describe('walkable decks', () => {
  test('interpolation follows the specified axis and supports flat and descending patches', () => {
    const surfaces: Surface[] = [
      [-2, 2, 0, 4, 0, 2, 'x'],
      [2, 5, 0, 4, 2, 2, 'z'],
      [2, 5, 4, 8, 2, 0, 'z'],
    ]
    expect(floorHeight(-2, 1, surfaces)).toBe(0)
    expect(floorHeight(1, 1, surfaces)).toBe(1.5)
    expect(floorHeight(2, 1, surfaces)).toBe(2)
    expect(floorHeight(4, 4, surfaces)).toBe(2)
    expect(floorHeight(4, 5, surfaces)).toBe(1.5)
    expect(floorHeight(4, 8, surfaces)).toBe(0)
    expect(floorHeight(0, 7, surfaces)).toBe(0)
    expect(floorHeight(0, 0)).toBe(0)
  })
  test('grounded sockets and a continuous route across the 2.4 metre cargo landing', () => {
    const room = deck(8).find((r) => r.kind === 'cargo_bay')!
    const h = (d: number) => floorHeight(0, room.entryZ - d, room.surfaces)
    expect(h(0)).toBe(0)
    expect(h(10)).toBeCloseTo(2.4)
    expect(h(16)).toBeCloseTo(1.2)
    expect(h(20)).toBe(0)
    for (let i = 1; i <= 205; i++) expect(Math.abs(h(i / 10) - h((i - 1) / 10))).toBeLessThan(0.041)
    for (const room of deck(92, 75)) {
      for (const z of [room.entryZ, exitZ(room)]) expect(floorHeight(0, z, room.surfaces)).toBe(0)
    }
  })
  test('both actor radii stop at each exposed edge while rays pass above handrails', () => {
    for (const r of deck(8)) {
      for (const [a, b, c, d] of r.rails) {
        const x = (a + c) / 2,
          z = (b + d) / 2
        const h = floorHeight(x, z, r.surfaces)
        const rails = roomBounds(r).bounds.filter(isPerimeter)
        const normal = new Vector3(d - b, 0, a - c).normalize()
        const center = new Vector3(x, h, z)
        const origin = center.clone().addScaledVector(normal, -0.76)
        for (const radius of [0.32, 0.37]) {
          const feet = origin.clone()
          for (let i = 0; i < 20; i++) slide(feet, normal.clone().multiplyScalar(0.08), radius, rails)
          expect(feet.clone().sub(center).dot(normal)).toBeLessThanOrEqual(-radius + 0.001)
        }
        if (r.kind === 'reactor_walkway') {
          origin.y = 1.55
          expect(clearance(origin, origin.clone().add(normal), rails)).toBeCloseTo(1)
        }
      }
    }
  })

  test('both 8.1 m sanctuary slopes meet the 6.8 m flat crossing without overlapping floors', () => {
    const r = deck(8)[3]!
    const surfaces = r.surfaces!
    for (const [i, a] of surfaces.entries()) {
      for (const b of surfaces.slice(i + 1)) {
        expect(a[1] <= b[0] || b[1] <= a[0] || a[3] <= b[2] || b[3] <= a[2]).toBe(true)
      }
    }
    const { bounds } = roomBounds(r)
    const mid = r.entryZ - 16
    for (const x of [-8.5, 8.5]) {
      const p = new Vector3(x, 0, mid + 12)
      for (let i = 0; i <= 240; i++) {
        const z = 12 - i / 10
        expect(p.z).toBeCloseTo(mid + z)
        p.y = floorHeight(x, p.z, surfaces)
        expect(p.y).toBeCloseTo(-3.8 * Math.min(1, Math.max(0, (11.5 - Math.abs(z)) / 8.1)))
        slide(p, new Vector3(0, 0, -0.1), 0.37, bounds)
      }
    }
    for (const at of [r.devices[0]!.at, r.bonusSupply!.center]) {
      expect(floorHeight(...at, surfaces)).toBeCloseTo(-3.8)
    }
  })

  test('both sockets connect by switching sides around the planter in the plaza', () => {
    const r = deck(8)[3]!
    const { bounds, slideDoor } = roomBounds(r)
    slideDoor(1)
    const mid = r.entryZ - 16
    const feet = new Vector3(0, 0, r.entryZ)
    const delta = new Vector3()
    function walk(x: number, z: number) {
      const steps = Math.ceil(Math.hypot(x - feet.x, mid + z - feet.z) / 0.1)
      delta.set((x - feet.x) / steps, 0, (mid + z - feet.z) / steps)
      for (let i = 0; i < steps; i++) {
        slide(feet, delta, 0.37, bounds)
        const y = floorHeight(feet.x, feet.z, r.surfaces)
        expect(Math.abs(y - feet.y)).toBeLessThan(0.047)
        feet.y = y
      }
      expect(feet.x).toBeCloseTo(x)
      expect(feet.z).toBeCloseTo(mid + z)
    }
    walk(0, 12.2)
    walk(-8.5, 12.2)
    walk(-8.5, 0)
    walk(-3, 0)
    for (let i = 1; i <= 32; i++) {
      const a = (i * Math.PI) / 32
      walk(-3 * Math.cos(a), -3 * Math.sin(a))
    }
    walk(8.5, 0)
    walk(8.5, -12.2)
    walk(0, -12.2)
    walk(0, -16)
    expect(feet.y).toBe(0)
  })

  test('a player can circle behind every bench and reach both ramp mouths on flat ground', () => {
    const r = deck(8)[3]!
    const mid = r.entryZ - 16
    const { bounds } = roomBounds(r)
    bounds.push(crateBounds(r.bonusSupply!).translate(new Vector3(0, -3.8, 0)))
    const p = new Vector3(6.9, -3.8, mid)
    const delta = new Vector3()
    for (let i = 1; i <= 360; i++) {
      const a = (i * Math.PI) / 180
      const x = 6.9 * Math.cos(a),
        z = mid + 6.9 * Math.sin(a)
      slide(p, delta.set(x - p.x, 0, z - p.z), 0.37, bounds)
      expect(p.x).toBeCloseTo(x)
      expect(p.z).toBeCloseTo(z)
      expect(floorHeight(p.x, p.z, r.surfaces)).toBeCloseTo(-3.8)
    }
    for (const side of [-1, 1]) {
      for (const z of [-3.4, 0, 3.4]) {
        expect(floorHeight(side * 9, mid + z, r.surfaces)).toBeCloseTo(-3.8)
      }
    }
  })

  test('the overlook and ramp rails retain walkers and the solid planter has cut corners', () => {
    const r = deck(8)[3]!
    const { bounds } = roomBounds(r)
    const mid = r.entryZ - 16
    for (const s of [-1, 1]) {
      const p = new Vector3(0, 0, mid + s * 13)
      for (let i = 0; i < 30; i++) slide(p, new Vector3(0, 0, -s * 0.1), 0.37, bounds)
      expect(Math.abs(p.z - mid)).toBeGreaterThan(11.5)
      for (const dz of [-10, -6, -4, 4, 6, 10]) {
        p.set(s * 8.5, floorHeight(s * 8.5, mid + dz, r.surfaces), mid + dz)
        for (let i = 0; i < 30; i++) slide(p, new Vector3(-s * 0.1, 0, 0), 0.37, bounds)
        expect(Math.abs(p.x)).toBeGreaterThan(7.6)
      }
      p.set(s * 4, -3.8, mid)
      for (let i = 0; i < 50; i++) slide(p, new Vector3(-s * 0.1, 0, 0), 0.37, bounds)
      expect(s * p.x).toBeCloseTo(1.88 + 0.37)
    }
    const solid = (x: number, z: number) => bounds.some((b) => b.containsPoint(new Vector3(x, -3.3, mid + z)))
    expect(solid(0, 0)).toBe(true)
    expect(solid(1.8, 0)).toBe(true)
    expect(solid(1.8, 1.8)).toBe(false)
  })
})

test('seeded engineer devices, branches and supply caches remain paired', () => {
  const rooms = deck(91, 100)
  const replay = deck(91, 100)
  const sides = new Set<number>()
  for (const [i, r] of rooms.entries()) {
    expect(r.devices).toEqual(replay[i]!.devices)
    expect(r.sideRoom).toEqual(replay[i]!.sideRoom)
    const machine = r.devices[0]!
    if (r.sideRoom) {
      sides.add(r.sideRoom.side)
      expect(r.bonusSupply).toBeDefined()
      expect(generateSupplies(r)).toContainEqual(r.bonusSupply!)
      expect(Math.sign(machine.at[0])).toBe(r.sideRoom.side)
      if (r.kind === 'med_ward') {
        expect(machine.kind).toBe('fuse')
        expect(machine.at[1]).toBe(r.sideRoom.windowZ!)
        const from = new Vector3(0, 1.6, machine.at[1]),
          to = new Vector3(machine.at[0], 1.6, machine.at[1])
        expect(clearance(from, to, roomBounds(r).bounds)).toBeCloseTo(from.distanceTo(to))
      } else expect(machine.kind).toBe('console')
    } else if (r.kind === 'cargo_bay') {
      expect(floorHeight(...machine.at, r.surfaces)).toBeCloseTo(2.4)
      expect(r.enemies.every((e) => floorHeight(...e.at, r.surfaces) === 0)).toBe(true)
    } else if (r.kind === 'reactor_walkway') expect(machine.kind).toBe('arc')
  }
  expect(sides.size).toBe(2)
})
