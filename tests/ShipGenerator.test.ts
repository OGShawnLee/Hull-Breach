import { describe, expect, test } from 'bun:test'
import { Vector3 } from 'three'
import { clearance, crateBounds, isPerimeter, roomBounds, slide } from '../src/physics/Collision'
import { highIntensity } from '../src/world/Director'
import { combatRooms, exitZ, socket } from '../src/world/LevelTypes'
import { ShipGenerator } from '../src/world/ShipGenerator'
import { generateSupplies } from '../src/world/Supplies'

function voyage(seed: number, count: number) {
  const ship = new ShipGenerator(seed)
  return Array.from({ length: count }, () => ship.next())
}

describe('ShipGenerator', () => {
  test('the same seed reproduces the whole run including supplies', () => {
    const a = voyage(0, 60)
    const b = voyage(0, 60)
    expect(a).toEqual(b)
    expect(a.map(generateSupplies)).toEqual(b.map(generateSupplies))
    expect(a).not.toEqual(voyage(1, 60))
    expect(a[0]!.start).toEqual([0, 0])
  })

  test('distinct templates meet at a common socket, with a clear approach and safe spawns', () => {
    const rooms = voyage(42, 500)
    const combat = rooms.filter((r) => r.kind !== 'arboretum')
    for (let i = 0; i + combatRooms.length <= combat.length; i += combatRooms.length) {
      expect(new Set(combat.slice(i, i + combatRooms.length).map((r) => r.kind))).toEqual(
        new Set(combatRooms)
      )
      if (i) expect(combat[i]!.kind).not.toBe(combat[i - 1]!.kind)
    }
    for (let i = 0; i < rooms.length; i++) {
      const room = rooms[i]!
      expect(room.id).toBe(i + 1)
      expect(room.entryZ).toBe(i ? exitZ(rooms[i - 1]!) : 4)
      expect(room.entryZ).toBeGreaterThan(exitZ(room))
      expect(room.width).toBeGreaterThan(socket.halfWidth * 2)
      expect(room.height).toBeGreaterThan(socket.height)
      if (i) expect(room.kind).not.toBe(rooms[i - 1]!.kind)
      const cases = generateSupplies(room)
      const solid = roomBounds(room).bounds.concat(cases.map(crateBounds))
      for (const [x, z] of [room.start, ...room.enemies.map((e) => e.at)]) {
        const point = new Vector3(x, 0, z)
        expect(solid.some((b) => b.clone().expandByScalar(0.32).containsPoint(point))).toBe(false)
      }
      for (const box of [...room.crates, ...cases].map(crateBounds)) {
        expect(box.min.z).toBeGreaterThan(exitZ(room))
        expect(box.max.z).toBeLessThan(room.entryZ)
        expect(box.min.x >= 0.37 || box.max.x <= -0.37).toBe(true)
      }
    }
  })

  test('pressure allows at most two emergencies and four rooms without a rest', () => {
    for (const seed of [0, 8, 42, 0xffffffff]) {
      let high = 0,
        sinceRest = 0
      const rooms = voyage(seed, 500)
      expect(new Set(rooms.slice(0, 5).map((r) => r.scenario)).size).toBe(5)
      for (const room of rooms) {
        const rest = room.scenario === 'breathing_room'
        expect(room.kind === 'arboretum').toBe(rest)
        high = highIntensity(room.scenario) ? high + 1 : 0
        sinceRest = rest ? 0 : sinceRest + 1
        expect(high).toBeLessThanOrEqual(2)
        expect(sinceRest).toBeLessThanOrEqual(4)
        expect(room.enemies.length === 0).toBe(rest)
        expect(room.enemies.length).toBeLessThanOrEqual(room.scenario === 'blackout' ? 2 : 3)
        if (rest) expect(generateSupplies(room).length).toBeGreaterThan(0)
      }
    }
  })

  test('seed 8 leads to a quiet garden with optional growth lights and a guaranteed cache', () => {
    const room = voyage(8, 4)[3]!
    expect(room.kind).toBe('arboretum')
    expect(room.width).toBe(24.4)
    expect(room.height).toBe(17)
    expect([room.entryZ, exitZ(room)]).toEqual([-100, -132])
    expect(room.entryZ - exitZ(room)).toBe(32)
    expect(room.enemies).toHaveLength(0)
    expect(room.devices).toMatchObject([{ kind: 'console', link: 'power' }])
    expect(generateSupplies(room)).toMatchObject([{ drop: 'med' }])
  })
})

describe('room collision', () => {
  test('a sliding hatch blocks sight and movement, then leaves an open route with solid jambs', () => {
    const [a, b] = voyage(8, 2)
    const door = roomBounds(a!)
    const boxes = [...door.bounds, ...roomBounds(b!).bounds]
    const p = new Vector3(0, 1, b!.entryZ + 1),
      target = p.clone()
    target.z -= 2
    const walk = new Vector3(0, 0, -0.1)
    expect(clearance(p, target, boxes)).toBeLessThan(1)
    for (let i = 0; i < 20; i++) slide(p, walk, 0.37, boxes)
    expect(p.z).toBeGreaterThan(b!.entryZ)
    door.slideDoor(1)
    const above = new Vector3(0, socket.height + 0.2, b!.entryZ + 1)
    expect(clearance(above, above.clone().add(new Vector3(0, 0, -2)), boxes)).toBeLessThan(1)
    expect(clearance(p, target, boxes)).toBeCloseTo(p.distanceTo(target))
    for (let i = 0; i < 20; i++) slide(p, walk, 0.37, boxes)
    expect(p.z).toBeLessThan(b!.entryZ)
    p.set(2, 1, b!.entryZ + 1)
    for (let i = 0; i < 20; i++) slide(p, walk, 0.37, boxes)
    expect(p.z).toBeGreaterThan(b!.entryZ)
    expect(door.bounds.filter((b) => !isPerimeter(b))).toHaveLength(a!.crates.length)
  })
  test('alcoves on both sides admit a player but contain them at their back and sides', () => {
    const sides = new Set<number>()
    for (const room of voyage(27, 50)) {
      if (!room.alcove) continue
      const { side, bay, depth } = room.alcove
      sides.add(side)
      const { bounds } = roomBounds(room)
      const p = new Vector3(0, 1, room.entryZ - (bay + 0.5) * room.bayLength)
      const walk = new Vector3(0.1 * side, 0, 0)
      for (let i = 0; i < 100; i++) slide(p, walk, 0.37, bounds)
      expect(Math.abs(p.x)).toBeGreaterThan(room.width / 2)
      expect(Math.abs(p.x)).toBeLessThan(room.width / 2 + depth)
      walk.set(0, 0, -0.1)
      for (let i = 0; i < 40; i++) slide(p, walk, 0.37, bounds)
      expect(p.z).toBeGreaterThan(room.entryZ - (bay + 1) * room.bayLength)
    }
    expect(sides.size).toBe(2)
  })
})
