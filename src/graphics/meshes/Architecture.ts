import * as T from 'three'
import {
  alloy,
  amber,
  box,
  bronze,
  cyan,
  glow,
  group,
  iron,
  light,
  link,
  panel,
  plate,
  rod,
  rubber,
  trim,
} from '../Materials'
import { floorHeight } from '../../physics/Collision'
import type { Crate, Room, Surface } from '../../world/LevelTypes'
import { stencil } from './Bulkhead'
import { bridgeHalf } from '../../world/RoomTemplates'

const V = T.Vector3
const rust = 0xab7145

/** All deck boards share the physics patch's plane, including its exact endpoints. */
export function deck(parent: T.Group, surface: Surface) {
  const [x0, x1, z0, z1, y0, y1, axis] = surface
  const g = group(parent, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  const slope = y1 - y0,
    alongZ = axis === 'z'
  const width = Math.hypot(x1 - x0, alongZ ? 0 : slope)
  const length = Math.hypot(z1 - z0, alongZ ? slope : 0)
  if (alongZ) g.rotation.x = -Math.atan2(slope, z1 - z0)
  else g.rotation.z = Math.atan2(slope, x1 - x0)
  box(g, rubber, 0, -0.17, 0, width, 0.3, length)
  const n = Math.ceil(length / 0.73)
  for (let i = 0; i < n; i++) {
    const z = ((i + 0.5 - n / 2) * length) / n
    box(g, i % 2 ? 0x596260 : 0x535d5d, 0, -0.046, z, width - 0.04, 0.088, length / n - 0.021)
    for (const s of [-1, 1]) {
      box(g, rust, s * (width / 2 - 0.22), 0.005, z, 0.18, 0.012, length / n - 0.05)
      box(g, trim, s * 1.14, 0.005, z, 0.22, 0.01, 0.05)
    }
  }
  if (slope) {
    for (let i = 0; i < 3; i++)
      for (const s of [-1, 1])
        box(g, 0xcba165, s * 0.26, 0.007, length * 0.23 - i * 0.28, 0.59, 0.011, 0.085).rotation.y = -s * 0.4
  }
}

export function handrails(g: T.Group, room: Room) {
  for (const [x, z, a, b] of room.rails) {
    const h = floorHeight(x, z, room.surfaces),
      k = floorHeight(a, b, room.surfaces)
    for (const y of [0.15, 0.6, 1.05]) {
      link(g, y === 1.05 ? rust : iron, new V(x, h + y, z), new V(a, k + y, b), y === 1.05 ? 0.063 : 0.045)
    }
    const n = Math.ceil(Math.hypot(a - x, b - z) / 1.78)
    for (let i = 0; i <= n; i++) {
      const q = i / n,
        u = x + (a - x) * q,
        v = z + (b - z) * q,
        f = h + (k - h) * q
      box(g, iron, u, f + 0.49, v, 0.095, 1.09, 0.11)
      box(g, rubber, u, f + 0.1, v, 0.23, 0.18, 0.22)
      box(g, light(i % 3 === 0 ? 0xffb469 : 0x6a9293), u, f + 0.9, v, 0.106, 0.073, 0.12)
    }
  }
  if (room.kind === 'cargo_bay') {
    const [x, z] = room.devices[0]!.at
    const booth = group(g, x, 2.4, z)
    for (const s of [-1, 1]) {
      box(booth, iron, 1.26 * s, 1.52, -0.23, 0.14, 3.04, 0.27)
      box(booth, bronze, 1.26 * s, 2.78, 0.24, 0.16, 0.19, 1.24)
      box(booth, light(cyan), 1.26 * s, 1.56, -0.08, 0.06, 1.49, 0.02)
    }
    box(booth, rubber, 0, 3, 0.38, 2.85, 0.17, 1.66)
    box(booth, iron, 0, 0.6, -0.22, 2.55, 1.12, 0.14)
    box(booth, rubber, 0, 2.56, -0.23, 2.57, 0.47, 0.17)
    panel(booth, stencil('EXIT CONTROL', '#b4ece6', 6.2), 0, 2.56, -0.135, 2.19, 0.36)
    box(booth, light(cyan), 0, 2.893, 0.96, 2.35, 0.031, 0.09)
    for (let i = 0; i < 3; i++)
      for (const s of [-1, 1])
        box(
          booth,
          light(0x7cb7ac),
          -x + Math.sign(x) * (1.26 + i * 0.41),
          0.019,
          2.19 + s * 0.146,
          0.085,
          0.01,
          0.36
        ).rotation.y = -s * Math.sign(x) * 0.62
  }
}

export function medical(g: T.Group, style: Crate['style']) {
  const pale = 0xabbcb6
  if (style === 'bed') {
    box(g, rubber, 0, 0.17, 0, 0.82, 0.28, 1.62)
    box(g, iron, 0, 0.49, 0, 0.52, 0.62, 1.34)
    box(g, pale, 0, 0.82, 0, 1.18, 0.18, 2.24)
    box(g, 0x497071, 0, 0.97, 0, 1.08, 0.18, 2.12)
    box(g, 0xc9caca, 0, 1.09, -0.78, 0.87, 0.13, 0.43).rotation.x = 0.14
    for (const s of [-1, 1]) {
      box(g, trim, s * 0.575, 1.13, 0, 0.052, 0.055, 1.67)
      for (const j of [-1, 1]) box(g, trim, s * 0.575, 0.98, j * 0.8, 0.048, 0.35, 0.045)
      box(g, light(0x85c5c5), s * 0.5, 0.81, 0.99, 0.055, 0.071, 0.35)
    }
    for (const z of [-0.43, 0.36]) box(g, rubber, 0, 1.06, z, 1.09, 0.028, 0.085)
    rod(g, trim, 0, 3.95, 0, 0.092, 1.02)
    link(g, iron, new V(0, 3.5, 0), new V(0.62, 3.05, 0.34), 0.079)
    link(g, pale, new V(0.62, 3.05, 0.34), new V(0, 2.67, 0.13), 0.064)
    const lamp = group(g, 0, 2.55, 0.13)
    lamp.rotation.x = 0.36
    rod(lamp, pale, 0, 0, 0, 0.41, 0.17, 10)
    for (let i = 0; i < 6; i++)
      rod(lamp, light(0xb8dedb), Math.cos(i * 1.047) * 0.24, -0.1, Math.sin(i * 1.047) * 0.24, 0.081, 0.056)
  } else {
    rod(g, iron, 0, 1.39, 0, 0.62, 2.47, 10)
    for (const y of [0.19, 2.54]) rod(g, pale, 0, y, 0, 0.74, 0.35, 10)
    const face = group(g)
    face.rotation.y = -Math.sign(g.position.x) * 1.02
    plate(face, rubber, 0, 1.39, 0.52, 0.96, 2, 0.21)
    plate(face, light(0x295559), 0, 1.39, 0.64, 0.74, 1.8, 0.03)
    for (const s of [-1, 1]) box(face, light(cyan), s * 0.434, 1.43, 0.645, 0.037, 1.64, 0.042)
    const lid = group(face, -0.48, 1.42, 0.68)
    if (style === 'openPod') lid.rotation.y = -1.96
    plate(lid, 0x5c8484, 0.47, 0, 0, 0.88, 1.92, 0.086)
    plate(lid, light(0x254349), 0.47, 0.19, 0.06, 0.69, 1.19, 0.028)
    for (const [x, y] of [
      [0.22, 0.64],
      [0.49, 0.77],
      [0.8, 0.38],
      [0.54, 0.01],
      [0.15, -0.31],
      [0.74, -0.23],
    ] as const)
      link(lid, light(0x7eabaa), new V(0.41, 0.24, 0.08), new V(x, y, 0.086), 0.008)
    for (const [w, h] of [
      [0.28, 0.08],
      [0.08, 0.28],
    ] as const)
      box(lid, 0xba4f32, 0.47, -0.65, 0.075, w, h, 0.03)
  }
}

/** One continuous branch across the hatch and observation window bays. */
export function branch(parent: T.Group, room: Room) {
  const { side: s, depth, doorZ, windowZ } = room.sideRoom!
  const a = room.width / 2 - 0.56,
    h = room.height
  const w = depth + 0.56,
    l = windowZ === undefined ? 4 : 8
  const g = group(parent, s * a, 0, doorZ)
  const mid = l / 2 - 2
  box(g, iron, (s * w) / 2, -0.11, mid, w, 0.22, l)
  box(g, rubber, (s * w) / 2, h, mid, w, 0.18, l)
  box(g, 0x54686a, s * w, h / 2, mid, 0.22, h, l)
  for (const dz of [-2, l - 2]) {
    box(g, iron, (s * w) / 2, h / 2, dz, w, h, 0.24)
    for (let j = 0; j < 5; j++)
      box(g, trim, (s * w) / 2, 0.61 + j * 0.26, dz - Math.sign(dz) * 0.13, w, 0.06, 0.08)
  }
  for (let j = 0; j < l / 2; j++) {
    box(g, light(0x739596), s * (w - 0.14), 2.82, j * 2 - 1, 0.08, 0.05, 1.8)
    for (const y of [0.27, 0.44]) box(g, bronze, s * (w - 0.2), y, j * 2 - 1, 0.16, 0.1, 2)
    box(g, light(0x587270), (s * w) / 2, h - 0.21, j * 2 - 1, 1.9, 0.06, 0.21)
  }
  for (const d of [-1, 1]) {
    box(g, iron, 0, h / 2, d * 1.57, 0.23, h, 0.86)
    box(g, trim, 0, 1.33, d * 1.19, 0.3, 2.68, 0.15)
  }
  box(g, iron, 0, (h + 2.74) / 2, 0, 0.25, h - 2.74, 2.3)
  const sign = group(g, -s * 0.155, 3.13, 0)
  sign.rotation.y = (-s * Math.PI) / 2
  box(sign, rubber, 0, 0, 0, 2.7, 0.54, 0.12)
  panel(
    sign,
    stencil(
      windowZ === undefined ? 'SERVICE  /  ' + String(room.id).padStart(2, '0') : 'PHARMACY',
      '#b9d6d6',
      6
    ),
    0,
    0,
    0.07,
    2.21,
    0.36
  )
  for (let j = -2; j <= 2; j++)
    box(g, rust, -s * 0.47, 0.013, j * 0.32, 0.7, 0.018, 0.107).rotation.y = -s * 0.41
  if (windowZ === undefined) return
  box(g, iron, s * (w - 0.38), 1.62, 4, 0.67, 1.63, 1.26)
  const window = group(g, 0, 0, 4)
  window.rotation.y = (-s * Math.PI) / 2
  box(window, 0x8ea8a7, 0, 0.47, 0, 4, 0.94, 0.22)
  box(window, iron, 0, (h + 2.6) / 2, 0, 4, h - 2.6, 0.23)
  for (const y of [0.94, 2.6]) box(window, trim, 0, y, 0, 4, 0.12, 0.32)
  for (const x of [-1.93, 1.93]) box(window, iron, x, 1.8, 0, 0.14, 1.72, 0.31)
  const glass = new T.MeshBasicMaterial({
    color: 0x9abfc4,
    opacity: 0.29,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  })
  for (const d of [-1, 1]) {
    const shape = new T.Shape()
    shape.moveTo(1.9 * d, 1)
    for (const [x, y] of [
      [0.72, 1],
      [1.25, 1.36],
      [0.98, 1.53],
      [1.55, 1.62],
      [1.27, 2.21],
      [0.67, 2.54],
      [1.9, 2.54],
    ] as const)
      shape.lineTo(x * d, y)
    window.add(new T.Mesh(new T.ShapeGeometry(shape), glass))
    for (let j = 0; j < 4; j++)
      link(
        window,
        light(0x739197),
        new V(d * 1.66, 1.65, 0.014),
        new V(d * (1.49 + Math.sin(j * 4) * 0.25), 1.13 + j * 0.42, 0.014),
        0.008
      )
  }
  panel(window, stencil('ISOLATION    /    BREAK FUSE', '#ffc068', 10), 0, 2.97, 0.14, 3.4, 0.34)
}
/** A structural slice beyond the safety rail. Amber freight towers sit behind the first truss line. */
export function shaft(g: T.Group, i: number, s: number, edge: number) {
  const shell = group(g, s * edge, 0, 0)
  shell.scale.x = s
  box(shell, rubber, 6, -18, 0, 16, 1, 4.05)
  box(shell, iron, 13, -5, 0, 0.46, 31, 4.08)
  for (const y of [-14, -8, 5]) {
    box(shell, bronze, 7, y, 0, 12, 0.48, 0.42)
    box(shell, iron, 7, y + 0.33, 0, 12, 0.15, 0.68)
  }
  if (!(s > 0 && edge < 2 && i >= 1 && i <= 4)) {
    box(shell, iron, 3, -6, -1.88, 0.46, 26, 0.36)
    link(shell, 0x6f736a, new V(0.21, -0.4, -1.88), new V(7, -8, -1.88), 0.31)
    link(shell, 0x775347, new V(3, -6, -1.88), new V(8, 6, -1.88), 0.26)
    for (const j of [0, 1]) {
      const y = -2.7 - j * 7.2
      box(shell, iron, 3.8, y, 0, 1.7, 0.32, 4.05)
      box(shell, light(0xac6138), 2.93, y, 0, 0.03, 0.073, 3.18)
      box(shell, trim, 3.04, y + 0.69, 0, 0.063, 0.063, 4)
      for (const b of [-1.4, 0, 1.4]) box(shell, bronze, 3.04, y + 0.36, b, 0.065, 0.73, 0.07)
      for (const b of [0, 1])
        rod(shell, b ? iron : bronze, 3.5 + b * 0.36, y - 0.34, 0, 0.15, 4, 6).rotation.x = Math.PI / 2
    }
    const a = new V(2.86, i % 2 ? 4.8 : -2.68, -1.96),
      b = new V(2.86, i % 2 ? -2.68 : 4.8, 1.96)
    link(shell, 0x8d7254, a, b, 0.18)
    link(shell, light(0x385053), a.clone().setX(2.687), b.clone().setX(2.687), 0.035)
  }
  // Two displaced pipe galleries and knee braces give the shaft a scale reference.
  const tower = group(shell, 8 + (i % 3) * 1.52, 0, 0)
  box(tower, 0x4f5659, 0, -4, 0, 2.8, 28, 3.52)
  for (let k = 0; k < 10; k++) {
    const y = 5 - k * 2.32
    box(tower, iron, -1.48, y, 0, 0.39, 0.32, 3.74)
    box(tower, light(k % 3 ? 0x283537 : 0x513522), -1.69, y, 0, 0.04, 0.049, 3.74)
    for (let j = -2; j <= 2; j++) {
      if ((j + i * 3 + k) % 4 === 0) continue
      box(tower, light((k + j) % 3 === 0 ? 0x547e80 : 0x90603e), -1.43, y - 0.74, j * 0.57, 0.06, 0.27, 0.35)
    }
  }
  for (const y of [-12, -6.1, 3.4]) {
    box(shell, light(amber), 2.74, y, -1.87, 0.12, 0.32, 0.32)
    glow(shell, 0xf57d3e, 2.54, y, -1.8, 2.35, 2.35, 0.58)
  }
  box(shell, light(0x526361), 6, -9, 0, 0.26, 0.14, 4)
  if (i % 2 === 0 && !(s > 0 && edge < 2 && i >= 1 && i <= 4)) {
    for (const y of [-4.5, 5.3]) box(shell, iron, 4.4, y, 0, 1.12, 0.27, 4.04)
    for (const d of [-1, 1]) rod(shell, bronze, 5.1, -4, d * 1.37, 0.26, 22)
    glow(shell, 0x84bfbb, 4, -7, 0, 14, 14, 0.16)
  }
}

export function grating(g: T.Group) {
  const w = bridgeHalf
  for (let j = -9; j <= 9; j++) box(g, iron, 0, -0.046, j * 0.21, 2 * w, 0.09, 0.11)
  for (let j = -2; j <= 2; j++) box(g, rubber, j * 0.61, -0.13, 0, 0.09, 0.19, 4)
  for (const s of [-1, 1]) {
    box(g, bronze, s * (w - 0.19), -0.07, 0, 0.47, 0.15, 4)
    box(g, trim, s * w, -0.28, 0, 0.28, 0.35, 4)
    box(g, light(0xe8924d), s * (w - 0.28), 0.012, 0.1, 0.055, 0.015, 1.38)
    box(g, light(0x91623c), s * 0.97, -0.57, 0, 0.074, 0.09, 3.74)
  }
}

/** Independent rotor assembly. All vanes share one instanced draw. */
export function turbine(parent: T.Group, z: number) {
  const g = group(parent, 6.2, -3, z)
  rod(g, iron, 0, 0, 0, 2.89, 24, 20)
  const fins = new T.InstancedMesh(new T.BoxGeometry(0.45, 2.96, 0.68), alloy(0x786b58), 24 * 5)
  const pin = new T.Object3D()
  for (let i = 0; i < 5; i++) {
    const y = 7.4 - i * 4.3
    rod(g, rubber, 0, y, 0, 3.35, 0.87, 24)
    rod(g, trim, 0, y, 0, 3.41, 0.22, 24)
    rod(g, light(0xe27d38), 0, y - 0.54, 0, 3.16, 0.18, 24)
    rod(g, light(0x995631), 0, y + 0.54, 0, 3.16, 0.088, 24)
    for (let j = 0; j < 24; j++) {
      const a = (j * Math.PI) / 12
      pin.position.set(Math.sin(a) * 3.14, y - 2.16, Math.cos(a) * 3.14)
      pin.rotation.set(0.19, a, 0.25, 'YXZ')
      pin.updateMatrix()
      fins.setMatrixAt(i * 24 + j, pin.matrix)
    }
    glow(g, 0xe57d3d, -3.42, y - 0.54, 0, 4.7, 3.73, 0.56)
  }
  g.add(fins)
  return g
}
