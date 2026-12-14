import { Director } from './Director'
import {
  archetypes,
  exitZ,
  meridian,
  type Archetype,
  type Room,
  type Ship,
  type Spawn,
  type PickupKind,
} from './LevelTypes'
import { layout } from './RoomTemplates'

// Pure world generation is deliberately independent of the renderer and cosmetic randomness.
export function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) >>> 0
    let n = Math.imul(seed ^ (seed >>> 15), seed | 1)
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61)
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296
  }
}

export class ShipGenerator {
  private readonly random
  private readonly director
  private entry = 4
  private index = 0
  private bag: Archetype[] = []
  private previous?: Archetype
  constructor(readonly seed: number, private readonly ship: Ship = meridian) {
    this.random = seeded(seed)
    this.director = new Director(this.random)
  }

  next(): Room {
    const id = ++this.index
    const rand = this.random
    if (!this.bag.length) this.bag = [...archetypes]
    let choice = id === 1 ? 0 : Math.floor(rand() * this.bag.length)
    if (this.bag[choice] === this.previous) choice = (choice + 1) % this.bag.length
    const kind = this.bag.splice(choice, 1)[0]!
    this.previous = kind
    const { scenario, count, pressure } = this.director.next(id)
    const entryZ = this.entry
    const plan = layout(kind, entryZ, id, rand)
    const rest = scenario === 'breathing_room'
    const drops: PickupKind[] = ['med', 'plasma', 'stasis']
    const enemies: Spawn[] = Array.from({ length: count }, (_, i) => ({
      at: [
        (rand() - 0.5) * (kind === 'med_ward' ? 0.16 : 0.56),
        entryZ - (id === 1 ? 17.4 : 8 + i * 5 + rand() * 2),
      ],
      speed: 1.32 + pressure * 0.85 + rand() * 0.22,
      wakeDistance: (scenario === 'hull_stress' ? 10 : 7.5) + pressure * 2,
      drop: drops[(i + id - 1) % 3]!,
    }))
    const room: Room = {
      ...plan,
      ship: this.ship.ship,
      deck: this.ship.deck,
      entryZ,
      id,
      kind,
      scenario,
      start: [0, entryZ - 4],
      enemies,
      supplyDensity: rest ? 1 : 0.62 - pressure * 0.22,
      supplyDrops: rest ? ['med', 'plasma', 'stasis'] : ['plasma', rand() < 0.5 ? 'stasis' : 'med', 'med'],
    }
    if (plan.alcove) {
      const { side, depth, bay } = plan.alcove
      const x = side * (plan.width / 2 + depth - 1.15),
        z = entryZ - (bay + 0.5) * plan.bayLength
      if (!rest && rand() < 0.5) {
        const ambush = enemies[count - 1]!
        ambush.at = [x, z]
        ambush.wakeDistance = 6.9
      } else
        room.bonusSupply = { center: [x, z], size: [0.82, 0.49, 0.68], drop: rand() < 0.5 ? 'med' : 'stasis' }
    }
    this.entry = exitZ(room)
    return room
  }
}
