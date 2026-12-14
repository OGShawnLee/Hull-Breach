import { expect, test } from 'bun:test'
import { crateBounds, levelBounds } from '../src/physics/Collision'
import { level01 } from '../src/world/Level01'
import { generateSupplies } from '../src/world/Supplies'

test('density controls the number of cases without duplicating hosts', () => {
  for (const [supplyDensity, count] of [
    [-1, 0],
    [0, 0],
    [0.25, 2],
    [0.5, 4],
    [1, 8],
    [2, 8],
  ] as const)
    expect(generateSupplies({ ...level01, supplyDensity })).toHaveLength(count)
  expect(generateSupplies({ ...level01, crates: [] })).toEqual([])
})

test('placement follows cargo and is stable across deck rebuilds', () => {
  const cases = generateSupplies(level01)
  expect(generateSupplies({ ...level01, crates: [...level01.crates].reverse() })).toEqual(cases)
  expect(cases.map((item) => item.drop)).toEqual(['plasma', 'stasis', 'med', 'plasma'])
  const shifted = generateSupplies({
    ...level01,
    crates: [{ center: [2, -18], size: [1.4, 1.4, 1.5] }],
    supplyDensity: 1,
  })
  expect(shifted).toHaveLength(1)
  expect(Math.abs(shifted[0]!.center[1] + 18)).toBeLessThan(1.5)
})

test('at full density, cases sit by cargo, clear of the aisle, ribs, spawns and other solids', () => {
  const occupied = levelBounds(level01)
  for (const site of generateSupplies({ ...level01, supplyDensity: 1 })) {
    const box = crateBounds(site)
    const [x, z] = site.center
    const [w, , d] = site.size
    expect(Math.abs(x) - w / 2).toBeGreaterThanOrEqual(1.12)
    expect(occupied.some((b) => box.intersectsBox(b))).toBe(false)
    expect(
      level01.crates.some(
        (c) =>
          Math.abs(x - c.center[0]) < (w + c.size[0]) / 2 &&
          Math.abs(z - c.center[1]) - (d + c.size[2]) / 2 < 0.2
      )
    ).toBe(true)
    for (const [sx, sz] of [level01.start, ...level01.enemies.map((e) => e.at)])
      expect(Math.abs(x - sx) < w / 2 + 0.37 && Math.abs(z - sz) < d / 2 + 0.37).toBe(false)
    for (let i = 0; i < level01.bays; i++) {
      const ribZ = level01.entryZ - i * level01.bayLength
      if (Math.abs(ribZ - z) < 0.29 + d / 2)
        expect(Math.abs(x) + w / 2).toBeLessThan(level01.width / 2 - 1.38)
    }
    occupied.push(box)
  }
})

test('a blocked approach switches ends or skips the stack', () => {
  const deck = { ...level01, supplyDensity: 1, crates: [level01.crates[0]!] }
  const near = generateSupplies(deck)[0]!
  const start = near.center
  const far = generateSupplies({ ...deck, start })[0]!
  expect(far.center[1]).toBeLessThan(deck.crates[0]!.center[1])
  const enemies = [{ ...level01.enemies[0]!, at: far.center }]
  expect(generateSupplies({ ...deck, start, enemies })).toEqual([])
})
