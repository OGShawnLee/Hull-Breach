import type { Archetype, Crate, Room } from './LevelTypes'

interface Template {
  width: number
  height: number
  bays: number
  // x, distance from entrance, w, h, depth, silhouette
  props: readonly (readonly [number, number, number, number, number, Crate['style']?])[]
}

const plans: Record<Archetype, Template> = {
  engineering_corridor: {
    width: 7.6,
    height: 4.8,
    bays: 7,
    props: [
      [-2.44, 8.8, 1.34, 1.28, 1.62],
      [2.18, 13.4, 1.75, 1.48, 1.55],
      [-1.66, 20.8, 2.05, 1.22, 1.41],
    ],
  },
  cargo_bay: {
    width: 14,
    height: 7.5,
    bays: 8,
    props: [
      [-2.6, 7, 2.5, 3.8, 3, 'stack'],
      [3.1, 11, 2.8, 1.95, 4, 'stack'],
      [-3.4, 16, 2.7, 5.4, 3.3, 'stack'],
      [2.45, 21, 2.9, 4.2, 3.8, 'stack'],
      [-2.8, 26, 2.8, 2, 3, 'stack'],
    ],
  },
  med_ward: {
    width: 6.8,
    height: 3.85,
    bays: 6,
    props: [
      [-1.68, 6, 2.15, 2.68, 0.34, 'divider'],
      [1.59, 10, 2.31, 2.45, 0.35, 'divider'],
      [-1.64, 14, 2.23, 2.58, 0.33, 'divider'],
      [1.7, 18, 2.15, 2.44, 0.34, 'divider'],
    ],
  },
  maintenance_junction: {
    width: 7.8,
    height: 4.45,
    bays: 7,
    props: [
      [-2.2, 6, 1.57, 1.36, 1.55],
      [2.17, 11, 1.8, 1.5, 1.4],
      [-2.24, 21, 1.8, 1.28, 2],
    ],
  },
  reactor_walkway: {
    width: 9.6,
    height: 6.4,
    bays: 7,
    props: [
      ...[6, 14, 22].flatMap((z) => [-1, 1].map((s) => [s * 2.63, z, 1.52, 6.4, 1.62, 'pillar'] as const)),
    ],
  },
}

export function layout(kind: Archetype, entryZ: number, id: number, random: () => number) {
  const plan = plans[kind]
  const bays = plan.bays + Math.floor(random() * 2)
  const mirror = id === 1 ? 1 : random() < 0.5 ? 1 : -1
  const crates: Crate[] = plan.props.map(([x, z, w, h, d, style]) => ({
    center: [x * mirror, entryZ - z - (id === 1 ? 0 : random() * 0.65)],
    size: [w, h, d],
    style,
  }))
  const alcove: Room['alcove'] =
    kind === 'maintenance_junction' ? { side: random() < 0.5 ? -1 : 1, bay: 3, depth: 3.25 } : undefined
  const emergencyBays = Array.from({ length: bays }, (_, i) => i).filter(
    () => kind !== 'med_ward' && random() < 0.4
  )
  return { width: plan.width, height: plan.height, bayLength: 4, bays, crates, alcove, emergencyBays }
}
