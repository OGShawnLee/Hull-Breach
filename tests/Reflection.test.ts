import { expect, test } from 'bun:test'
import { Vector3 } from 'three'
import { nearbyBench, Reflection } from '../src/game/Reflection'
import { garden } from '../src/world/RoomTemplates'
import { ShipGenerator } from '../src/world/ShipGenerator'

const ship = new ShipGenerator(8)
const corridor = ship.next()
ship.next()
ship.next()
const room = ship.next()
const mid = room.entryZ - garden.half

function approach(angle: number, r = garden.seatRadius - 1.2) {
  return {
    position: new Vector3(Math.sin(angle) * r, garden.floor, mid + Math.cos(angle) * r),
    yaw: angle + Math.PI,
    pitch: -0.13,
  }
}

test('all four seats turn toward the tree and return to the exact approach pose', () => {
  expect(garden.benches).toHaveLength(4)
  for (const angle of garden.benches) {
    const seat = new Reflection()
    const player = approach(angle)
    const step = (press = false) => seat.update(0.05, player, room, press, true)
    expect(step()).toBe(false)
    expect(seat.prompt).toBe('Sit')
    expect(step(true)).toBe(true)
    for (let i = 0; i < 10; i++) step()
    expect(seat.pose).toBeGreaterThan(0)
    expect(seat.pose).toBeLessThan(1)
    for (let i = 0; i < 12; i++) step()
    expect(seat.prompt).toBe('Stand')
    const facing = new Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw))
    const tree = new Vector3(0, garden.floor, mid).sub(player.position).normalize()
    expect(facing.dot(tree)).toBeCloseTo(1, 6)
    expect(step(true)).toBe(true)
    for (let i = 0; i < 15; i++) expect(step()).toBe(true)
    expect(seat.active).toBe(false)
    expect(player).toEqual(approach(angle))
  }
})

test('bench interaction only starts in front of the bench on the plaza floor', () => {
  const angle = garden.benches[0]!
  const player = approach(angle)
  expect(nearbyBench(corridor, player.position)).toBeUndefined()
  expect(nearbyBench(room, approach(angle, 6.5).position)).toBeUndefined()
  expect(nearbyBench(room, approach(angle, 3).position)).toBeUndefined()
  expect(nearbyBench(room, player.position.clone().setY(0))).toBeUndefined()
  expect(new Reflection().update(0.05, player, room, true, false)).toBe(false)
})

test('E reverses a partial sit smoothly and reset clears a seated pose', () => {
  const seat = new Reflection()
  const player = approach(0.78)
  seat.update(0.65, player, room, true, true)
  const before = player.position.clone()
  seat.update(0.01, player, room, true, false)
  expect(player.position.distanceTo(before)).toBeLessThan(0.05)
  seat.update(1, player, room, false, true)
  expect(player).toEqual(approach(0.78))
  seat.update(1, player, room, true, true)
  seat.reset()
  expect(seat.active).toBe(false)
  expect(seat.pose).toBe(0)
  expect(seat.prompt).toBe('')
})
