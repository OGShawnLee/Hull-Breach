import { Director } from './Director'
import { combatRooms, exitZ, meridian, type Room, type Ship, type Spawn, type PickupKind } from './LevelTypes'
import { garden, layout } from './RoomTemplates'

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
  private bag: (typeof combatRooms)[number][] = []
  private previous?: Room['kind']
  constructor(readonly seed: number, private readonly ship: Ship = meridian) {
    this.random = seeded(seed)
    this.director = new Director(this.random)
  }

  next(): Room {
    const id = ++this.index
    const rand = this.random
    if (!this.bag.length) this.bag = [...combatRooms]
    let choice = id === 1 ? 0 : Math.floor(rand() * this.bag.length)
    if (this.bag[choice] === this.previous) choice = (choice + 1) % this.bag.length
    const { scenario, count, pressure } = this.director.next(id)
    // A rest interrupts the bag without consuming a combat template.
    const rest = scenario === 'breathing_room'
    const kind = rest ? 'arboretum' : this.bag.splice(choice, 1)[0]!
    if (!rest) this.previous = kind
    const entryZ = this.entry
    const plan = layout(kind, entryZ, id, rand)
    const drops: PickupKind[] = ['med', 'plasma', 'stasis']
    const enemies: Spawn[] = Array.from({ length: count }, (_, i) => ({
      at: [
        (rand() - 0.5) * (kind === 'med_ward' ? 0.16 : 0.56),
        entryZ - (id === 1 ? 17.4 : (kind === 'cargo_bay' ? 21 : 8) + i * 5 + rand() * 2),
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
    if (kind === 'arboretum') {
      room.bonusSupply = {
        center: [-2.15, entryZ - garden.half + 5.35],
        size: [0.82, 0.49, 0.68],
        drop: 'med',
      }
    } else if (plan.sideRoom) {
      const { side, depth, doorZ } = plan.sideRoom
      room.bonusSupply = {
        center: [side * (plan.width / 2 + depth - 1.38), doorZ],
        size: [0.82, 0.49, 0.68],
        drop: kind === 'med_ward' ? 'med' : rand() < 0.5 ? 'med' : 'stasis',
      }
    } else if (kind === 'reactor_walkway') {
      room.bonusSupply = {
        center: [1.02, entryZ - 6],
        size: [0.82, 0.49, 0.68],
        drop: 'stasis',
      }
    }
    this.entry = exitZ(room)
    return room
  }
}
