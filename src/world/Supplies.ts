import { crateBounds, levelBounds } from '../physics/Collision'
import type { Crate, Level, Supply } from './LevelTypes'

const size = [0.82, 0.49, 0.68] as const
const aisleHalfWidth = 1.12
// The angled foot of a corridor rib extends farther inward than the wall collider.
const braceDepth = 1.38
const braceHalfWidth = 0.29

/** Find a free end of each cargo stack, then distribute the requested count along the deck. */
export function generateSupplies(level: Level): Supply[] {
  const density = Math.min(1, Math.max(0, level.supplyDensity))
  if (!density) return level.bonusSupply ? [level.bonusSupply] : []
  const occupied = levelBounds(level)
  const spawns = [level.start, ...level.enemies.map((e) => e.at)]
  const sites: Crate[] = []
  const cargo = [...level.crates].sort((a, b) => b.center[1] - a.center[1] || a.center[0] - b.center[0])

  for (const {
    center: [x, z],
    size: [w, , d],
  } of cargo) {
    // Keep the case along the exposed edge of the parent without projecting into the aisle.
    const lateral = Math.max(aisleHalfWidth + size[0] / 2, Math.abs(x) - w / 2 + size[0] / 2 + 0.1)
    if (!x) continue
    for (const end of [1, -1]) {
      const cz = z + end * ((d + size[2]) / 2 + 0.12)
      const along = level.entryZ - cz
      const nearestRib = Math.round(along / level.bayLength) * level.bayLength
      const nearBrace = Math.abs(along - nearestRib) < braceHalfWidth + size[2] / 2 + 0.06
      const maxLateral = level.width / 2 - (nearBrace ? braceDepth : 0.56) - size[0] / 2 - 0.07
      const offset = Math.min(lateral, maxLateral)
      if (offset - size[0] / 2 < aisleHalfWidth || Math.abs(offset - Math.abs(x)) >= (size[0] + w) / 2)
        continue
      const cx = Math.sign(x) * offset
      const site: Crate = { center: [cx, cz], size }
      const bounds = crateBounds(site).expandByScalar(0.06)
      // Reserve space at the latch for the player to approach and stomp.
      const approach = bounds.clone()
      if (end > 0) approach.max.z += 0.92
      else approach.min.z -= 0.92
      if (occupied.some((box) => box.intersectsBox(approach))) continue
      if (
        spawns.some(
          ([sx, sz]) => Math.abs(cx - sx) < size[0] / 2 + 0.6 && Math.abs(cz - sz) < size[2] / 2 + 0.6
        )
      )
        continue
      occupied.push(approach)
      sites.push(site)
      break
    }
  }

  const count = Math.round(sites.length * density)
  const result: Supply[] = []
  // Sample one stack per interval. Alternate sides when both are available.
  for (let i = 0; i < count; i++) {
    const start = Math.floor((i * sites.length) / count)
    const end = Math.floor(((i + 1) * sites.length) / count)
    const previous = result[i - 1]
    const site =
      sites.slice(start, end).find((s) => !previous || s.center[0] * previous.center[0] < 0) ?? sites[start]!
    result.push({ ...site, drop: level.supplyDrops[i % level.supplyDrops.length]! })
  }
  if (level.bonusSupply) result.push(level.bonusSupply)
  return result
}
