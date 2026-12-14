import { Box3, Mesh, Ray, Matrix4, Vector3 } from 'three'
import { exitZ, type Crate, type Level } from '../world/LevelTypes'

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

/** The body position is at the feet. Slide along each unobstructed axis. */
export function slide(p: Vector3, delta: Vector3, radius: number, boxes: readonly Box3[]) {
  for (const axis of ['x', 'z'] as const) {
    if (!delta[axis]) continue
    p[axis] += delta[axis]
    for (const { min, max } of boxes) {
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

/** Mutable cargo is registered by identity, after the four perimeter boxes. */
export function setObstacle(boxes: Box3[], box: Box3, solid: boolean) {
  const index = boxes.indexOf(box, 4)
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
  for (const crate of level.crates) bounds.push(crateBounds(crate))
  return bounds
}
