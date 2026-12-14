import * as T from 'three'
import type { PickupKind } from '../world/LevelTypes'

export const iron = 0x515554,
  rubber = 0x191d1c,
  trim = 0x8d9690,
  bronze = 0x88523c
export const cyan = 0x80e4d3,
  amber = 0xb96947
export const up = new T.Vector3(0, 1, 0)
export const supplyColors: Record<PickupKind, number> = { plasma: 0xffb25a, med: 0x97ffb6, stasis: 0x66eaff }
export const shipMark = 'M0 32 17 2h8L8 32zM13 32l14-25 4 7-10 18zM26 32l7-13 7 13z'
// Cache entries and module-level assets outlive streamed scenes.
const sharedResources = new WeakSet<object>()
export function shared<T extends object>(resource: T): T {
  sharedResources.add(resource)
  return resource
}

export function disposeTree(root: T.Object3D) {
  root.removeFromParent()
  const owned = new Set<T.Material | T.BufferGeometry | T.Texture>()
  root.traverse((node) => {
    if (node instanceof T.InstancedMesh) node.dispose()
    if (node instanceof T.Mesh || node instanceof T.Points) owned.add(node.geometry)
    if (node instanceof T.Mesh || node instanceof T.Points || node instanceof T.Sprite) {
      for (const mat of Array.isArray(node.material) ? node.material : [node.material]) {
        if (!sharedResources.has(mat)) {
          owned.add(mat)
          if (mat.map) owned.add(mat.map)
        }
      }
    }
  })
  for (const asset of owned) if (!sharedResources.has(asset)) asset.dispose()
  root.clear()
}

const cube = shared(new T.BoxGeometry())
const sphere = shared(new T.IcosahedronGeometry(1, 0))
const plane = shared(new T.PlaneGeometry())
const alloys = new Map<number, T.MeshPhongMaterial>()
const paints = new Map<number, T.MeshBasicMaterial>()
type Finish = number | T.Material

export function randomSource(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function canvasMap(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}

const wear = canvasMap(256, 256, (c) => {
  const rand = randomSource(18)
  c.fillStyle = '#e1e0d9'
  c.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 17500; i++) {
    c.fillStyle = rand() < 0.35 ? '#ffffff95' : '#210f0718'
    c.fillRect(rand() * 256, rand() * 256, rand() * 2, rand() * 3)
  }
  // Small oxidized patches and streaks break up the metal without adding geometry.
  for (let i = 0; i < 75; i++) {
    const x = rand() * 256,
      y = rand() * 256
    const radius = rand() * 15 + 2
    const stain = c.createRadialGradient(x, y, 0, x, y, radius)
    stain.addColorStop(0, '#914f303c')
    stain.addColorStop(1, '#67321900')
    c.fillStyle = stain
    c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    for (let j = 0; j < 24; j++) {
      c.fillStyle = rand() < 0.8 ? '#68341e35' : '#f4f9ea85'
      c.fillRect(
        x + (rand() - 0.5) * radius * 1.5,
        y + (rand() - 0.5) * radius * 1.5,
        rand() * 2,
        0.7 + rand() ** 5 * 11
      )
    }
  }
  for (let i = 0; i < 240; i++) {
    c.fillStyle = rand() < 0.5 ? '#48383121' : '#ffffffcc'
    c.fillRect(rand() * 256, rand() * 256, 0.3 + rand(), rand() ** 4 * 45)
  }
})
wear.wrapS = wear.wrapT = T.RepeatWrapping

export function alloy(color: number) {
  if (!alloys.has(color))
    alloys.set(
      color,
      new T.MeshPhongMaterial({
        color,
        specular: 0x383838,
        shininess: 26,
        flatShading: true,
        map: wear,
      })
    )
  return shared(alloys.get(color)!)
}

export function light(color: number) {
  if (!paints.has(color)) paints.set(color, new T.MeshBasicMaterial({ color }))
  return shared(paints.get(color)!)
}

export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}

export function part(
  parent: T.Object3D,
  geometry: T.BufferGeometry,
  finish: Finish,
  x: number,
  y: number,
  z: number,
  w = 1,
  h = 1,
  d = 1
) {
  const obj = new T.Mesh(geometry, typeof finish === 'number' ? alloy(finish) : finish)
  obj.scale.set(w, h, d)
  obj.position.set(x, y, z)
  parent.add(obj)
  return obj
}

export function box(
  parent: T.Object3D,
  finish: Finish,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number
) {
  return part(parent, cube, finish, x, y, z, w, h, d)
}

export function rock(
  parent: T.Object3D,
  finish: Finish,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number
) {
  return part(parent, sphere, finish, x, y, z, w, h, d)
}

export function panel(
  parent: T.Object3D,
  finish: Finish,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number
) {
  return part(parent, plane, finish, x, y, z, w, h)
}

/** Cut corners and a narrow highlight around a fabricated plate. */
const plates = new Map<number, T.BufferGeometry>()
export function plate(
  parent: T.Object3D,
  finish: Finish,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  cut = 0.15
) {
  if (!plates.has(cut)) {
    const a = 0.5 - cut
    const shape = new T.Shape()
    shape.moveTo(-a, -0.5)
    for (const [u, v] of [
      [a, -0.5],
      [0.5, -a],
      [0.5, a],
      [a, 0.5],
      [-a, 0.5],
      [-0.5, a],
      [-0.5, -a],
    ] as const)
      shape.lineTo(u, v)
    shape.closePath()
    plates.set(
      cut,
      new T.ExtrudeGeometry(shape, {
        depth: 0.92,
        bevelSize: 0.035,
        bevelThickness: 0.04,
        bevelSegments: 1,
      }).center()
    )
  }
  return part(parent, shared(plates.get(cut)!), finish, x, y, z, w, h, d)
}

const rods = new Map<number, T.CylinderGeometry>()
export function rod(
  parent: T.Object3D,
  finish: Finish,
  x: number,
  y: number,
  z: number,
  radius: number,
  height: number,
  sides = 8,
  ratio = 1
) {
  const key = sides * 1000 + ratio
  if (!rods.has(key)) rods.set(key, new T.CylinderGeometry(ratio, 1, 1, sides))
  return part(parent, shared(rods.get(key)!), finish, x, y, z, radius, height, radius)
}

export function link(
  parent: T.Object3D,
  finish: Finish,
  a: T.Vector3,
  b: T.Vector3,
  radius: number,
  taper = 1
) {
  const v = b.clone().sub(a)
  const obj = rod(
    parent,
    finish,
    (a.x + b.x) / 2,
    (a.y + b.y) / 2,
    (a.z + b.z) / 2,
    radius,
    v.length(),
    6,
    taper
  )
  obj.quaternion.setFromUnitVectors(up, v.normalize())
  return obj
}

export const haze = canvasMap(128, 128, (c) => {
  const gradient = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [x, alpha] of [
    [0, 1],
    [0.09, 0.76],
    [0.28, 0.33],
    [0.6, 0.09],
    [1, 0],
  ] as const)
    gradient.addColorStop(x, 'rgba(255,255,255,' + alpha + ')')
  c.fillStyle = gradient
  c.fillRect(0, 0, 128, 128)
})

export function glow(
  parent: T.Object3D,
  color: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  opacity: number
) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: haze,
      color,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      opacity,
    })
  )
  sprite.position.set(x, y, z)
  sprite.scale.set(w, h, 1)
  parent.add(sprite)
  return sprite
}

export function stain(
  parent: T.Object3D,
  color: number,
  x: number,
  z: number,
  w: number,
  h: number,
  opacity = 0.96
) {
  const shadow = panel(
    parent,
    new T.MeshBasicMaterial({ map: haze, color, transparent: true, depthWrite: false, opacity }),
    x,
    0.018,
    z,
    w,
    h
  )
  shadow.rotation.x = -Math.PI / 2
  return shadow
}

const batchMat = new T.MeshPhongMaterial({
  vertexColors: true,
  flatShading: true,
  map: wear,
  specular: 0x333333,
  shininess: 24,
})
const batchLit = new T.MeshBasicMaterial({ vertexColors: true })

for (const asset of [batchMat, batchLit, wear, haze]) shared(asset)

/** Flatten into a single set of buffers per finish. Expanding indexed vertices
 * here avoids cloning and transforming hundreds of temporary geometries per bay. */
export function batch(root: T.Group, shade?: (position: T.Vector3, color: T.Color) => void) {
  root.updateWorldMatrix(true, true)
  const inverse = root.matrixWorld.clone().invert()
  const sets: T.Mesh[][] = [[], []]
  root.traverse((obj) => {
    if (!(obj instanceof T.Mesh) || obj.userData.dynamic) return
    const mat = obj.material
    if (mat.transparent || mat.vertexColors || (mat.map && mat.map !== wear)) return
    sets[mat instanceof T.MeshBasicMaterial ? 1 : 0]!.push(obj)
  })
  const local = new T.Matrix4(),
    normal = new T.Matrix3()
  const p = new T.Vector3(),
    col = new T.Color()
  sets.forEach((list, lit) => {
    if (!list.length) return
    const count = list.reduce(
      (sum, { geometry }) => sum + (geometry.index?.count ?? geometry.getAttribute('position').count),
      0
    )
    const positions = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)
    const normals = new Float32Array(count * 3)
    const uvs = new Float32Array(count * 2)
    let offset = 0
    for (const obj of list) {
      local.multiplyMatrices(inverse, obj.matrixWorld)
      normal.getNormalMatrix(local)
      const geo = obj.geometry
      const pos = geo.getAttribute('position'),
        n = geo.getAttribute('normal'),
        uv = geo.getAttribute('uv')
      const indices = geo.index?.array
      const material = obj.material as T.MeshPhongMaterial | T.MeshBasicMaterial
      const size = indices?.length ?? pos.count
      for (let i = 0; i < size; i++, offset++) {
        const v = indices ? indices[i]! : i
        p.fromBufferAttribute(pos, v)
          .applyMatrix4(local)
          .toArray(positions, offset * 3)
        col.copy(material.color)
        if (!lit && shade) shade(p, col)
        col.toArray(colors, offset * 3)
        p.fromBufferAttribute(n, v)
          .applyNormalMatrix(normal)
          .toArray(normals, offset * 3)
        uvs[offset * 2] = uv.getX(v)
        uvs[offset * 2 + 1] = uv.getY(v)
      }
      obj.removeFromParent()
    }
    const merged = new T.BufferGeometry()
    merged.setAttribute('position', new T.BufferAttribute(positions, 3))
    merged.setAttribute('normal', new T.BufferAttribute(normals, 3))
    merged.setAttribute('uv', new T.BufferAttribute(uvs, 2))
    merged.setAttribute('color', new T.BufferAttribute(colors, 3))
    root.add(new T.Mesh(merged, lit ? batchLit : batchMat))
  })
}
