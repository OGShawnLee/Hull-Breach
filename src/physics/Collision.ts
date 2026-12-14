import { Box3, Mesh, Ray, Matrix4, Vector3 } from 'three'
import { exitZ, socket, type Surface, type Room, type Crate, type Level } from '../world/LevelTypes'
import { benchStep, garden, gardenOutline } from '../world/RoomTemplates'

const ray = new Ray()
const contact = new Vector3()
const expanded = new Box3()
const direction = new Vector3()

/**
 * Rigid batches keep nearby triangles together. Reject whole spans of triangles
 * before invoking Three's exact ray test. Draw ranges are local to each batch.
 */
export function indexSurface(mesh: Mesh) {
  const geo = mesh.geometry
  const pos = geo.getAttribute('position')
  if (geo.index || pos.count < 300) return
  const spans: { start: number; count: number; box: Box3 }[] = []
  const v = new Vector3()
  const spanSize = 96
  for (let start = 0; start < pos.count; start += spanSize) {
    const count = Math.min(spanSize, pos.count - start)
    const box = new Box3()
    for (let i = start; i < start + count; i++) box.expandByPoint(v.fromBufferAttribute(pos, i))
    spans.push({ start, count, box })
  }
  const local = new Ray(),
    inverse = new Matrix4()
  const raycast = mesh.raycast
  mesh.raycast = (caster, hits) => {
    local.copy(caster.ray).applyMatrix4(inverse.copy(mesh.matrixWorld).invert())
    if (!local.intersectsBox(geo.boundingBox!)) return
    const { start, count } = geo.drawRange
    try {
      for (const span of spans) {
        if (!local.intersectsBox(span.box)) continue
        geo.setDrawRange(span.start, span.count)
        raycast.call(mesh, caster, hits)
      }
    } finally {
      geo.setDrawRange(start, count)
    }
  }
}

/** Piecewise planar deck. Unspecified patches, including the door sockets, are at zero. */
export function floorHeight(x: number, z: number, surfaces: readonly Surface[] = []) {
  for (const [x0, x1, z0, z1, start, end, axis] of surfaces) {
    if (x < x0 || x > x1 || z < z0 || z > z1) continue
    const fraction = axis === 'z' ? (z - z0) / (z1 - z0) : (x - x0) / (x1 - x0)
    return start + (end - start) * fraction
  }
  return 0
}

/** The body position is at the feet. Slide along each unobstructed axis. */
export function slide(p: Vector3, delta: Vector3, radius: number, boxes: readonly Box3[]) {
  for (const axis of ['x', 'z'] as const) {
    if (!delta[axis]) continue
    p[axis] += delta[axis]
    for (const { min, max } of boxes) {
      if (min.y >= p.y + 1.9 || max.y < p.y - 0.04) continue
      if (p.x <= min.x - radius || p.x >= max.x + radius || p.z <= min.z - radius || p.z >= max.z + radius)
        continue
      p[axis] = delta[axis] > 0 ? min[axis] - radius : max[axis] + radius
    }
  }
}

/** Shorten a segment to the nearest wall. A small padding protects the camera near plane. */
export function clearance(from: Vector3, to: Vector3, boxes: readonly Box3[], padding = 0) {
  direction.subVectors(to, from)
  let length = direction.length()
  ray.set(from, direction.normalize())
  for (const box of boxes) {
    expanded.copy(box).expandByScalar(padding)
    if (ray.intersectBox(expanded, contact)) length = Math.min(length, from.distanceTo(contact))
  }
  return length
}

export function crateBounds({ center: [x, z], size: [w, h, d] }: Crate) {
  return new Box3(new Vector3(x - w / 2, 0, z - d / 2), new Vector3(x + w / 2, h, z + d / 2))
}

const perimeter = new WeakSet<Box3>()
export function boundary(box: Box3) {
  perimeter.add(box)
  return box
}
export function isPerimeter(box: Box3) {
  return perimeter.has(box)
}
/** Mutable cargo is registered by identity. Walls and moving door leaves are never cargo. */
export function setObstacle(boxes: Box3[], box: Box3, solid: boolean) {
  const index = boxes.indexOf(box)
  if (solid && index === -1) boxes.push(box)
  if (!solid && index !== -1) boxes.splice(index, 1)
}

export function levelBounds(level: Level) {
  const { width, height, entryZ } = level
  const end = exitZ(level)
  const side = width / 2 - 0.56
  const bounds = [
    new Box3(new Vector3(-width, 0, end - 1), new Vector3(-side, height, entryZ)),
    new Box3(new Vector3(side, 0, end - 1), new Vector3(width, height, entryZ)),
    new Box3(new Vector3(-width, 0, entryZ - 0.35), new Vector3(width, height, entryZ + 1)),
    new Box3(new Vector3(-width, 0, end - 1), new Vector3(width, height, end + 0.35)),
  ]
  for (const box of bounds) perimeter.add(box)
  for (const crate of level.crates) bounds.push(crateBounds(crate))
  return bounds
}

/** Each room owns its exit jambs. Only the current room needs a solid rear seal. */
export function roomBounds(room: Room) {
  const { width, height, entryZ, sideRoom: alcove, bayLength } = room
  const end = exitZ(room),
    side = width / 2 - 0.56
  const bounds: Box3[] = []
  function wall(left: number, right: number, far: number, near: number) {
    const b = new Box3(new Vector3(left, 0, far), new Vector3(right, height, near))
    bounds.push(b)
    perimeter.add(b)
    return b
  }
  for (const s of [-1, 1]) {
    const edge = (x: number, z1: number, z2: number) => wall(s < 0 ? -x - 1 : x, s < 0 ? -x : x + 1, z1, z2)
    if (alcove && s === alcove.side) {
      const near = (alcove.windowZ ?? alcove.doorZ) + bayLength / 2,
        far = alcove.doorZ - bayLength / 2
      const left = s * side
      const jamb = (z0: number, z1: number) => wall(left - 0.11, left + 0.11, z0, z1)
      jamb(far, alcove.doorZ - 1.14)
      jamb(alcove.doorZ + 1.14, alcove.doorZ + 2)
      if (alcove.windowZ !== undefined) {
        jamb(alcove.windowZ - 2, near).max.y = 0.94
        jamb(alcove.windowZ - 2, near).min.y = 2.6
      }
      edge(side, near, entryZ)
      edge(side, end, far)
      edge(side + alcove.depth, far, near)
      const l = s < 0 ? -side - alcove.depth : side
      for (const z of [near, far]) wall(l, l + alcove.depth, z - 0.13, z + 0.13)
    } else if (room.kind !== 'arboretum') edge(side, end, entryZ)
    const inner = socket.halfWidth
    // Each side of the connection closes the gap up to its own wall width.
    for (const z of [end, entryZ])
      wall(s < 0 ? -width : inner, s < 0 ? -inner : width, z - socket.thickness / 2, z + socket.thickness / 2)
  }
  // The lintel limits steep camera rays while leaving the floor path clear.
  for (const z of [end, entryZ])
    wall(-socket.halfWidth, socket.halfWidth, z - socket.thickness / 2, z + socket.thickness / 2).min.y =
      socket.height
  if (room.kind === 'arboretum') {
    const { half, floor, planter, benches, seatRadius } = garden
    const mid = entryZ - half
    const outline = gardenOutline()
    // Short, contiguous AABBs follow the diagonal hull without clipping the ramp mouths.
    for (const [i, [x, z]] of outline.entries()) {
      const [a, b] = outline[(i + 1) % outline.length]!
      if (z === b) continue // the common socket owns the end face
      const n = x === a ? 1 : Math.ceil(Math.abs(a - x) / 0.22)
      for (let j = 0; j < n; j++) {
        const u = x + ((a - x) * j) / n,
          v = mid + z + ((b - z) * j) / n
        const dx = (a - x) / n,
          dz = (b - z) / n
        wall(
          Math.min(u, u + dx) - 0.18,
          Math.max(u, u + dx) + 0.18,
          Math.min(v, v + dz) - 0.12,
          Math.max(v, v + dz) + 0.12
        ).min.y = floor
      }
    }
    // Fill the octagon in strips, including its interior. The planter dimension is the apothem.
    const flat = planter * (Math.SQRT2 - 1)
    const dz = (planter - flat) / 6
    for (let i = 0; i <= 6; i++) {
      const w = planter - Math.max(0, i - 1) * dz
      const depth = flat + i * dz
      const strip = wall(-w, w, mid - depth, mid + depth)
      strip.min.y = floor
      strip.max.y = floor + 1
    }
    const trunk = wall(-0.65, 0.65, mid - 0.65, mid + 0.65)
    trunk.min.y = floor
    trunk.max.y = 3.7
    for (const angle of benches) {
      for (let i = -2; i <= 2; i++) {
        const a = angle + i * benchStep,
          x = Math.sin(a) * seatRadius,
          z = mid + Math.cos(a) * seatRadius
        const b = wall(x - 0.32, x + 0.32, z - 0.32, z + 0.32)
        b.min.y = floor
        b.max.y = floor + 0.87
      }
    }
  }
  for (const [x1, z1, x2, z2] of room.rails) {
    const n = Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(z2 - z1)) / 1.5)
    for (let i = 0; i < n; i++) {
      const x = x1 + ((x2 - x1) * i) / n,
        z = z1 + ((z2 - z1) * i) / n
      const a = x1 + ((x2 - x1) * (i + 1)) / n,
        b = z1 + ((z2 - z1) * (i + 1)) / n
      const rail = wall(
        Math.min(x, a) - 0.06,
        Math.max(x, a) + 0.06,
        Math.min(z, b) - 0.06,
        Math.max(z, b) + 0.06
      )
      if (room.kind === 'arboretum') rail.min.y = garden.floor
      rail.max.y = Math.max(floorHeight(x, z, room.surfaces), floorHeight(a, b, room.surfaces)) + 1.08
    }
  }
  const leaves = [-1, 1].map(() => wall(0, 0, end - 0.14, end + 0.14))
  function slideDoor(open: number) {
    const half = socket.halfWidth
    leaves.forEach((b, i) => {
      const left = i ? open * half : -(open + 1) * half
      b.min.x = left
      b.max.x = left + half
      b.max.y = socket.height
    })
  }
  slideDoor(0)
  const back = new Box3(new Vector3(-width, 0, entryZ - 0.17), new Vector3(width, height, entryZ + 0.16))
  perimeter.add(back)
  for (const crate of room.crates) bounds.push(crateBounds(crate))
  return { bounds, back, slideDoor }
}
