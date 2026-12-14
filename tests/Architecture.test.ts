import { describe, expect, test } from 'bun:test'
import { Vector3 } from 'three'
import { floorHeight, isPerimeter, roomBounds, slide, clearance } from '../src/physics/Collision'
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
