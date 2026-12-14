import type { Archetype, Crate, Room, Device, Rail, Surface, Branch, Point } from './LevelTypes'

interface Template {
  width: number
  height: number
  bays: number
  // x, distance from entrance, w, h, depth, silhouette
  props: readonly (readonly [number, number, number, number, number, Crate['style']?])[]
}

const plans: Record<Exclude<Archetype, 'arboretum'>, Template> = {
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
    width: 16,
    height: 8.4,
    bays: 10,
    props: [
      [-4.68, 18, 3.15, 3.8, 3.6, 'stack'],
      [4.7, 21, 3.1, 2, 4, 'stack'],
      [-3.35, 26, 2.8, 5.55, 3.3, 'stack'],
      [3.05, 29, 2.9, 3.75, 3.8, 'stack'],
      [-3.8, 34, 3.2, 2, 3, 'stack'],
    ],
  },
  med_ward: {
    width: 9,
    height: 4.45,
    bays: 7,
    props: [
      [-2.65, 6, 1.18, 1.18, 2.28, 'bed'],
      [2.91, 9, 1.3, 2.72, 1.36, 'pod'],
      [2.32, 15, 1.18, 1.18, 2.28, 'bed'],
      [-2.95, 21, 1.3, 2.72, 1.36, 'openPod'],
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
    width: 15,
    height: 8,
    bays: 7,
    props: [],
  },
}
export const bridgeHalf = 1.72
export const gallery = { half: 5.65, ramp: 1.93, rise: 2.4, start: 1.2, top: 7.2, lip: 12, end: 20 }

// Local Z is measured from the tree. The lower plaza meets both pairs of ramps at the waist.
export const garden = {
  half: 16,
  wall: 12.2,
  shoulder: 10.4,
  end: 6.8,
  bend: 4.5,
  lip: 11.5,
  waist: 3.4,
  inside: 7.6,
  floor: -3.8,
  planter: 1.88,
  benches: [0.78, -0.78, Math.PI + 0.78, Math.PI - 0.78],
  seatRadius: 5.3,
}

// Keep the same seat slat spacing as the benches move out from the tree.
export const benchStep = 0.42 / garden.seatRadius

/** Clockwise wall panels. Both sockets occupy the short end faces. */
export function gardenOutline(): Point[] {
  const { end, half, shoulder, lip, wall, bend } = garden
  const side: Point[] = [
    [end, half],
    [shoulder, lip],
    [wall, bend],
    [wall, -bend],
    [shoulder, -lip],
    [end, -half],
  ]
  return [...side, ...side.map(([x, z]): Point => [-x, -z])]
}

function sanctuary(
  entryZ: number
): Pick<
  Room,
  | 'width'
  | 'height'
  | 'bays'
  | 'bayLength'
  | 'crates'
  | 'emergencyBays'
  | 'surfaces'
  | 'rails'
  | 'devices'
  | 'sideRoom'
  | 'alcove'
  | 'rimSide'
> {
  const { half, wall, shoulder, bend, lip, waist, inside, floor } = garden
  const mid = entryZ - half
  const surfaces: Surface[] = [[-wall, wall, mid - waist, mid + waist, floor, floor, 'z']]
  const rails: Rail[] = []
  for (const end of [-1, 1]) {
    const top = mid + end * lip,
      bottom = mid + end * waist,
      turn = mid + end * bend
    const far = Math.min(top, bottom),
      near = Math.max(top, bottom)
    // Reserve the retaining wall footprint between the two elevations.
    surfaces.push([
      -inside + 0.04,
      inside - 0.04,
      far + (end < 0 ? 0.04 : 0),
      near - (end > 0 ? 0.04 : 0),
      floor,
      floor,
      'z',
    ])
    rails.push([-inside, top, inside, top])
    for (const side of [-1, 1]) {
      const x = side * inside,
        edge = side * (wall - 0.5),
        corner = side * (shoulder - 0.5)
      surfaces.push([
        Math.min(x, side * wall),
        Math.max(x, side * wall),
        far,
        near,
        end > 0 ? floor : 0,
        end > 0 ? 0 : floor,
        'z',
      ])
      rails.push([x, top, x, bottom], [corner, top, edge, turn], [edge, turn, edge, bottom])
    }
  }
  return {
    width: wall * 2,
    height: 17,
    bays: half / 2,
    bayLength: 4,
    crates: [],
    emergencyBays: [],
    surfaces,
    rails,
    devices: [{ kind: 'console', link: 'power', at: [1.08, mid + 2.34], yaw: 0.42 }],
  }
}

function balcony(z: number, rails: Rail[], decks: Surface[]) {
  const { half, ramp, rise, start, top, lip, end } = gallery
  decks.push(
    [-ramp, ramp, z - top, z - start, rise, 0, 'z'],
    [-half, half, z - lip, z - top, rise, rise, 'z'],
    [-ramp, ramp, z - end, z - lip, 0, rise, 'z']
  )
  for (const s of [-1, 1]) {
    const a = s * ramp,
      b = s * half
    rails.push(
      [a, z, a, z - start],
      [a, z - start, a, z - top],
      [a, z - top, b, z - top],
      [b, z - top, b, z - lip],
      [b, z - lip, a, z - lip],
      [a, z - lip, a, z - end]
    )
  }
}

export function layout(kind: Archetype, entryZ: number, id: number, random: () => number) {
  if (kind === 'arboretum') return sanctuary(entryZ)
  const plan = plans[kind]
  const bays = plan.bays + Math.floor(random() * 2)
  const mirror = id === 1 ? 1 : random() < 0.5 ? 1 : -1
  const crates: Crate[] = plan.props.map(([x, z, w, h, d, style]) => ({
    center: [x * mirror, entryZ - z - (id === 1 ? 0 : random() * 0.65)],
    size: [w, h, d],
    style,
  }))
  const surfaces: Surface[] = []
  const rails: Rail[] = []
  const devices: Device[] = []
  const z = entryZ
  let sideRoom: Branch | undefined
  let rimSide: Room['rimSide']
  if (kind === 'cargo_bay') {
    balcony(z, rails, surfaces)
    devices.push({ kind: 'console', link: 'exit', at: [mirror * 3.66, z - 11.37], yaw: 0 })
  } else if (kind === 'reactor_walkway') {
    for (const s of [-1, 1]) rails.push([s * bridgeHalf, z, s * bridgeHalf, z - bays * 4])
    devices.push({ kind: 'arc', at: [0, z - 14], yaw: 0 })
  } else if (kind === 'engineering_corridor') {
    rimSide = mirror
    rails.push([mirror * 3.17, z - 4, mirror * 3.17, z - (bays - 1) * 4])
    devices.push({ kind: 'console', link: 'power', at: [mirror * 3, z - 6], yaw: (-mirror * Math.PI) / 2 })
  } else {
    const med = kind === 'med_ward'
    const side = med ? (-mirror as 1 | -1) : random() < 0.5 ? -1 : 1
    sideRoom = { side, bay: 3, depth: med ? 4.35 : 4.1, doorZ: z - 14, windowZ: med ? z - 10 : undefined }
    const yaw = (-side * Math.PI) / 2
    if (med)
      devices.push({
        kind: 'fuse',
        link: 'side',
        at: [side * (plan.width / 2 + sideRoom.depth - 0.77), z - 10],
        yaw,
      })
    else devices.push({ kind: 'console', link: 'side', at: [side * (plan.width / 2 - 0.78), z - 12.63], yaw })
  }
  const emergencyBays = Array.from({ length: bays }, (_, i) => i).filter(
    (i) => kind !== 'med_ward' && (kind === 'cargo_bay' && i >= bays - 2 ? i === bays - 2 : random() < 0.4)
  )
  return {
    width: plan.width,
    height: plan.height,
    bayLength: 4,
    bays,
    crates,
    sideRoom,
    alcove: kind === 'maintenance_junction' ? sideRoom : undefined,
    emergencyBays,
    surfaces,
    rails,
    devices,
    rimSide,
  }
}
