import { expect, test } from 'bun:test'
import { EventBus } from '../src/core/EventBus'
import { Inventory } from '../src/game/Inventory'

test('fresh runs restore cargo, equipment, key slots and cursor', () => {
  const inv = new Inventory(new EventBus())
  inv.toggle()
  inv.takeSelected()
  inv.add('stasis_pack')
  inv.move(-1, -1)
  expect(inv.cursor).toBe(11)
  inv.keyItems[0] = 'Key'
  inv.reset()
  expect(inv.open).toBe(false)
  expect(inv.cursor).toBe(0)
  expect(inv.weapons).toEqual(['Plasma Cutter', null, null, null])
  expect(inv.keyItems).toEqual([null, null])
  expect(inv.slots).toEqual([
    { type: 'plasma_ammo', count: 12 },
    { type: 'med_pack', count: 1 },
    ...Array(10).fill(null),
  ])
})

test('plasma spills into an empty slot and reloads drain across stacks', () => {
  const inv = new Inventory(new EventBus())
  expect(inv.add('plasma_ammo', 13)).toBe(true)
  expect(inv.selected?.count).toBe(18)
  expect(inv.slots[2]?.count).toBe(7)
  expect(inv.takeAmmo(10)).toBe(10)
  expect(inv.takeAmmo(10)).toBe(10)
  expect(inv.selected).toBeNull()
  expect(inv.ammo).toBe(5)
  expect(inv.takeAmmo(10)).toBe(5)
  expect(inv.takeAmmo(10)).toBe(0)
  expect(inv.slots[1]?.type).toBe('med_pack')
})

test('a full grid accepts only complete pickups that fit existing stacks', () => {
  const inv = new Inventory(new EventBus())
  for (let i = 0; i < 10; i++) expect(inv.add('med_pack')).toBe(true)
  const revision = inv.revision
  expect(inv.add('stasis_pack')).toBe(false)
  expect(inv.add('med_pack')).toBe(false)
  expect(inv.add('plasma_ammo', 7)).toBe(false)
  expect(inv.revision).toBe(revision)
  expect(inv.ammo).toBe(12)
  expect(inv.add('plasma_ammo', 6)).toBe(true)
  expect(inv.takeSelected()).toEqual({ type: 'plasma_ammo', count: 18 })
  expect(inv.takeSelected()).toBeNull()
  expect(inv.add('stasis_pack')).toBe(true)
  expect(inv.selected?.type).toBe('stasis_pack')
})

test('damage dismisses an open projection exactly once across restarts', () => {
  const bus = new EventBus()
  const inv = new Inventory(bus)
  let closes = 0
  bus.on('holoClose', () => closes++)
  for (let i = 0; i < 3; i++) {
    inv.reset()
    inv.toggle()
    bus.emit('hurt')
    bus.emit('hurt')
    expect(inv.open).toBe(false)
  }
  expect(closes).toBe(3)
})
