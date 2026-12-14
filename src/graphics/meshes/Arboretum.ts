import * as T from 'three'
import type { Room } from '../../world/LevelTypes'
import { floorHeight } from '../../physics/Collision'
import { benchStep, garden, gardenOutline } from '../../world/RoomTemplates'
import {
  batch,
  box,
  bronze,
  canvasMap,
  group,
  haze,
  iron,
  light,
  link,
  part,
  plate,
  randomSource,
  rock,
  rod,
  trim,
} from '../Materials'
import { blossom, fallingPetals } from './Blossom'

const V = T.Vector3
const tau = Math.PI * 2
const { half, floor, lip, waist, inside, bend, wall, shoulder, planter } = garden
const steel = 0x465465,
  black = 0x141921,
  nickel = 0x8497a8
const warm = 0xff9950
const radial = (a: number, r: number, y: number) => new V(Math.sin(a) * r, y, Math.cos(a) * r)
const sides = [-1, 1]
// Local distance from the centreline to the wall between the waist and each overlook.
const wallAt = (z: number) => wall - (Math.max(0, Math.abs(z) - bend) * (wall - shoulder)) / (lip - bend)

function shade(p: T.Vector3, c: T.Color) {
  const r = Math.hypot(p.x, p.z)
  const contact = Math.max(0, 1 - Math.abs(p.y - floor) * 1.7)
  const edge = Math.min(1, Math.max(0, Math.abs(p.x) - inside + 1))
  const shadow = 1 - contact * (edge * 0.48 + Math.max(0, 1 - r / 3.2) * 0.65)
  const bounce = Math.max(0, 1 - r / 7.2) * Math.max(0, 1 - Math.abs(p.y) / 6)
  c.multiplyScalar(shadow * (0.82 + Math.max(0, p.y) * 0.09))
  c.r *= 1 + 5 * bounce
  c.b *= 1 + 1.2 * bounce
}

function orbit(g: T.Group, angle: number, r = 0, y = 0) {
  const obj = group(g, Math.sin(angle) * r, y, Math.cos(angle) * r)
  obj.rotation.y = angle
  return obj
}

function hoop(g: T.Group, r: number, y: number, tube: number, color: number | T.Material) {
  part(g, new T.TorusGeometry(r, tube, 6, 64), color, 0, y, 0).rotation.x = Math.PI / 2
}

function benches(g: T.Group) {
  for (const [i, a] of garden.benches.entries()) {
    const seat = orbit(g, a, 0, floor)
    const r = garden.seatRadius
    for (let k = -2; k <= 2; k++) {
      const section = orbit(seat, k * benchStep, r)
      box(section, black, 0, 0.4, 0, 0.43, 0.12, 0.61)
      for (const d of [-1, 0, 1]) box(section, steel, 0, 0.483, d * 0.18, 0.412, 0.053, 0.16)
      box(section, iron, 0, 0.72, 0.27, 0.435, 0.41, 0.074).rotation.x = 0.15
      box(section, nickel, 0, 0.91, 0.299, 0.442, 0.04, 0.082)
      box(section, light(0xb17647), 0, 0.361, -0.299, 0.36, 0.024, 0.02)
      if (Math.abs(k) === 2) {
        box(section, steel, 0, 0.3, 0, 0.073, 0.6, 0.51)
        box(section, trim, 0, 0.65, 0, 0.073, 0.061, 0.56)
        box(section, black, 0, 0.044, 0, 0.23, 0.088, 0.54)
      }
    }
    const item = group(seat, 0.32, 0.512, r - 0.035)
    item.rotation.y = 0.46 - i * 0.32
    if (i === 0) {
      rock(item, 0xc8b193, 0, 0.19, 0, 0.227, 0.242, 0.216)
      plate(item, black, 0, 0.19, -0.143, 0.35, 0.235, 0.135)
      for (let j = 0; j < 3; j++) box(item, light(0x588b9a), 0, 0.17 + j * 0.04, -0.214, 0.275, 0.012, 0.01)
      for (const s of sides) rod(item, bronze, s * 0.192, 0.16, 0, 0.093, 0.072).rotation.z = Math.PI / 2
    } else if (i === 1) {
      plate(item, iron, 0, 0.023, 0, 0.33, 0.43, 0.045).rotation.x = -Math.PI / 2
      box(item, black, 0, 0.05, 0, 0.304, 0.012, 0.37)
      box(item, light(warm), -0.105, 0.059, -0.162, 0.055, 0.01, 0.011)
    } else if (i === 2) {
      box(item, 0x935232, 0, 0.148, 0, 0.51, 0.296, 0.32)
      box(item, black, 0, 0.216, 0, 0.525, 0.032, 0.334)
      for (const s of sides) {
        box(item, nickel, s * 0.166, 0.218, -0.17, 0.07, 0.1, 0.038)
        box(item, black, s * 0.09, 0.32, 0, 0.034, 0.08, 0.054)
      }
      box(item, iron, 0, 0.36, 0, 0.225, 0.033, 0.056)
    }
  }
}

function ramps(g: T.Group, room: Room, mid: number) {
  const run = lip - waist,
    length = Math.hypot(run, floor)
  const landingWidth = (2 * shoulder) / 15
  const panelWidth = (2 * inside) / 11
  for (const s of sides) {
    const landing = group(g, 0, 0, (s * (lip + half)) / 2)
    box(landing, black, 0, -0.22, 0, 2 * shoulder, 0.4, half - lip)
    for (let j = -7; j <= 7; j++) {
      const x = j * landingWidth
      box(landing, steel, x, -0.065, 0, landingWidth - 0.021, 0.13, half - lip)
      box(landing, iron, x, 0.006, 0, 0.023, 0.012, half - lip)
      box(landing, light(j % 2 ? warm : 0x738797), x, 0.014, s * -2.06, 0.56, 0.018, 0.035)
    }
    const face = group(g, 0, 0, s * lip)
    box(face, black, 0, floor / 2, 0, 2 * inside, -floor, 0.075)
    for (let j = -5; j <= 5; j++) {
      const x = j * panelWidth
      plate(face, steel, x, -1.9, -s * 0.09, panelWidth - 0.15, 3.42, 0.1)
      for (let k = 0; k < 4; k++) box(face, black, x, -0.91 - k * 0.107, -s * 0.15, 0.89, 0.061, 0.05)
      box(face, light(0x6d91a2), x, -3.29, -s * 0.16, 1.15, 0.056, 0.04)
    }
    for (const hand of sides) {
      const ramp = group(g, hand * inside, floor / 2, (s * (lip + waist)) / 2)
      ramp.rotation.x = s * Math.atan2(floor, run)
      const w = wall - inside
      box(ramp, black, (hand * w) / 2, -0.18, 0, w, 0.33, length)
      for (let j = 0; j < 34; j++) {
        const z = s * ((j + 0.5) / 34 - 0.5) * length
        const width = wallAt(waist + (run * (j + 0.5)) / 34) - 0.5 - inside
        box(ramp, j % 2 ? steel : iron, (hand * w) / 2, -0.042, z, w, 0.084, length / 34 - 0.011)
        box(ramp, nickel, (hand * width) / 2, 0.006, z, width - 0.13, 0.015, 0.041)
        for (const x of [0.19, width - 0.19]) {
          box(ramp, black, hand * x, 0.013, z, 0.146, 0.025, length / 34)
          box(ramp, light(warm), hand * x, 0.028, z, 0.044, 0.009, length / 34 - 0.025)
        }
        // The fascia closes the entire side of the slope down to the plaza.
        const dz = waist + ((j + 0.5) * run) / 34,
          h = floorHeight(hand * inside, mid + s * dz, room.surfaces) - floor
        box(g, steel, hand * inside, floor + h / 2, s * dz, 0.078, h, run / 34)
        if (j % 4 === 2) box(g, black, hand * (inside - 0.066), floor + h / 2, s * dz, 0.12, h, 0.11)
      }
    }
  }
  for (const [x, z, a, b] of room.rails) {
    const start = new V(x, floorHeight(x, z, room.surfaces), z - mid)
    const end = new V(a, floorHeight(a, b, room.surfaces), b - mid)
    for (const y of [0.14, 0.57, 1.03]) {
      const lift = new V(0, y, 0)
      link(
        g,
        y === 1.03 ? nickel : steel,
        start.clone().add(lift),
        end.clone().add(lift),
        y === 1.03 ? 0.054 : 0.034
      )
    }
    const count = Math.ceil(start.distanceTo(end) / 1.42)
    for (let j = 0; j <= count; j++) {
      const p = start.clone().lerp(end, j / count)
      box(g, steel, p.x, p.y + 0.5, p.z, 0.076, 1.03, 0.076)
      box(g, black, p.x, p.y + 0.095, p.z, 0.17, 0.19, 0.17)
      box(g, light(warm), p.x, p.y + 0.86, p.z, 0.083, 0.056, 0.083)
    }
  }
}

function plaza(g: T.Group) {
  box(g, black, 0, floor - 0.135, 0, 2 * inside, 0.22, 2 * lip)
  box(g, steel, 0, floor - 0.12, 0, 2 * wall, 0.226, waist * 2)
  const tile = (2 * inside) / 11
  for (let i = -5; i <= 5; i++)
    for (let j = -7; j <= 7; j++) {
      box(g, (i + j) % 2 ? 0x465062 : 0x39404d, i * tile, floor - 0.042, j * 1.53, tile - 0.015, 0.084, 1.514)
    }
  for (const r of [2.65, 2.76, 4.08, 4.24, 4.31, garden.seatRadius + 0.26])
    hoop(g, r, floor, 0.022, r === 4.08 ? bronze : iron)
  for (let i = 0; i < 64; i++) {
    const seg = orbit(g, (tau * i) / 64, 0, floor)
    box(seg, black, 0, 0.005, 4.18, 0.34, 0.015, 0.098)
    box(seg, i % 4 ? trim : light(warm), 0, 0.015, 4.18, 0.2, 0.016, 0.031)
    box(seg, steel, 0, 0.009, 2.86, 0.18, 0.019, 0.069)
  }
  benches(g)
}

// A single stencil sheet for all repeated wayfinding and deck numbers.
class Signs {
  private readonly rows = ['ARBORETUM  /  O2 GARDEN', 'QUIET ZONE', 'DECK 06', 'DECK 05', 'DECK 04']
  private readonly pos: number[] = []
  private readonly uv: number[] = []
  add(face: T.Group, row: number, x: number, y: number, z: number, w: number, h: number) {
    const matrix = new T.Matrix4().compose(face.position, face.quaternion, face.scale)
    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 0],
      [1, 1],
      [0, 1],
    ] as const) {
      const p = new V(x + (u - 0.5) * w, y + (v - 0.5) * h, z).applyMatrix4(matrix)
      this.pos.push(p.x, p.y, p.z)
      this.uv.push(u, 1 - (row + 1 - v) / this.rows.length)
    }
  }
  build(g: T.Group) {
    const map = canvasMap(1536, 128 * this.rows.length, (c) => {
      c.font = 'bold 103px Bahnschrift, Arial, sans-serif'
      c.textAlign = 'center'
      this.rows.forEach((text, i) => {
        c.fillStyle = i === 1 ? '#ffc486' : '#c5e2ef'
        c.setTransform(i === 0 ? 1 : i === 1 ? 2 : 2.7, 0, 0, 1, 768, 128 * i + 100)
        c.fillText(text, 0, 0, i === 0 ? 1490 : i === 1 ? 727 : 530)
      })
    })
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.add(new T.Mesh(geo, new T.MeshBasicMaterial({ map, alphaTest: 0.4 })))
  }
}

function perimeter(g: T.Group, signs: Signs, tier: number) {
  const outline = gardenOutline()
  for (const [i, [x, z]] of outline.entries()) {
    const [a, b] = outline[(i + 1) % outline.length]!
    const w = Math.hypot(a - x, b - z)
    const face = group(g, (x + a) / 2, tier * 4.5, (z + b) / 2)
    face.rotation.y = Math.atan2(b - z, x - a)
    if (tier === 0) {
      if (z === b) continue
      box(face, black, 0, 0.35, 0, w + 0.09, 8.3, 0.25)
      for (let j = -1; j <= 1; j++) {
        const k = (j * w) / 3
        plate(face, steel, k, 0.44, 0.12, w * 0.291, 7.4, 0.08, 0.08)
        box(face, black, k, 1.6, 0.19, w * 0.19, 3.4, 0.078)
        for (const d of sides) box(face, light(0x7093a4), k + d * w * 0.076, 1.62, 0.235, 0.031, 2.9, 0.012)
        if (j !== 0)
          for (let n = 0; n < 7; n++) box(face, steel, k, 2.92 - n * 0.155, 0.245, w * 0.134, 0.064, 0.068)
      }
      for (let j = 0; j < 3; j++) {
        const y = 3.51 + j * 0.223
        rod(face, j === 1 ? bronze : steel, 0, y, 0.26, 0.084, w + 0.05).rotation.z = Math.PI / 2
        for (const d of sides) rod(face, trim, d * w * 0.32, y, 0.26, 0.108, 0.055).rotation.z = Math.PI / 2
        if (x === a) {
          const u = -w / 2 + 0.39 + j * 0.224
          rod(face, j === 1 ? bronze : iron, u, -0.09, 0.32, 0.089, 7.56).rotation.y = 0.1
          for (const h of [-3, -1, 1, 3]) rod(face, nickel, u, h, 0.32, 0.114, 0.097)
        }
      }
      const row = x === a ? 1 : Math.abs(z - b) > 5 ? 0 : 1
      const y = x === a ? -1.85 : row ? 2.25 : 1.39
      const size = row ? 2.84 : 4.89
      box(face, black, 0, y, 0.269, size + 0.42, 0.79, 0.085)
      signs.add(face, row, 0, y, 0.32, size, 0.48)
      for (const d of sides) box(face, light(warm), d * (size / 2 + 0.13), y, 0.32, 0.029, 0.33, 0.02)
    } else {
      // Each window is recessed behind the rail and a deep sill.
      const h = tier === 3 ? 3.5 : 4.5
      box(face, steel, 0, h / 2, -0.085, w + 0.12, h, 0.22)
      box(face, black, 0, -0.22, 0.68, w + 0.12, 0.46, 1.65)
      box(face, steel, 0, -0.19, 1.47, w - 0.53, 0.34, 0.23)
      box(face, light(0xa3d7fa), 0, -0.36, 1.59, w - 1.48, 0.042, 0.025)
      for (const y of [0.18, 0.58, 1.06]) box(face, nickel, 0, y, 1.43, w - 0.47, 0.051, 0.067)
      for (let j = -3; j <= 3; j++) {
        box(face, iron, (j * (w - 0.79)) / 6, 0.54, 1.43, 0.057, 1.08, 0.072)
      }
      const door = i % 3 === 2
      if (door) {
        plate(face, black, 0, 1.32, 0.1, 2.36, 2.68, 0.19)
        for (const d of sides) {
          plate(face, steel, d * 0.485, 1.27, 0.23, 0.84, 2.28, 0.13)
          box(face, light(0x8db9d1), d * 1.108, 1.48, 0.22, 0.034, 1.56, 0.024)
        }
        box(face, black, 0, -0.135, 1.605, 2.09, 0.39, 0.051)
        signs.add(face, tier + 1, 0, -0.135, 1.637, 1.81, 0.347)
      }
      for (const d of sides) {
        const width = w / 2 - (door ? 1.87 : 0.65),
          cx = d * (w / 2 - 0.52 - width / 2)
        box(face, black, cx, 1.92, 0.098, width + 0.15, 1.93, 0.18)
        box(face, light((i + tier) % 4 === 0 ? 0x517286 : 0xb5e5ff), cx, 1.94, 0.202, width, 1.51, 0.035)
        box(face, light(0xe4f8ff), cx, 2.665, 0.23, width, 0.092, 0.03)
        box(face, black, cx, 1.62, 0.235, width, 0.068, 0.038)
        for (let j = -1; j <= 1; j++) box(face, steel, cx + (j * width) / 3.1, 1.93, 0.247, 0.062, 1.57, 0.12)
        box(face, nickel, cx, 1.13, 0.23, width + 0.17, 0.083, 0.35)
      }
    }
    const y = tier === 0 ? 0.35 : 1.84,
      h = tier === 0 ? 8.3 : 4.32
    box(face, black, -w / 2 + 0.12, y, 0.29, 0.55, h, 0.64)
    box(face, steel, -w / 2 + 0.127, y, 0.64, 0.28, h, 0.18)
    box(face, nickel, -w / 2 + 0.12, y, 0.743, 0.094, h - 0.38, 0.048)
    link(
      face,
      steel,
      new V(-w / 2 + 0.16, y + 0.36, 0.44),
      new V(-w / 2 + 0.53, y + h / 2 - 0.24, 1.45),
      0.175
    )
  }
}

function skylight(g: T.Group) {
  // The structural lid is pierced by a luminous, louvred oculus.
  part(g, new T.RingGeometry(4.68, 19, 64), steel, 0, 17, 0).rotation.x = Math.PI / 2
  rod(g, light(0xd8f4ff), 0, 17, 0, 4.69, 0.07, 64)
  for (const r of [1.16, 3.92, 4.61, 5.21, 6.07, 7.3]) hoop(g, r, 16.84, 0.11, black)
  for (const r of [3.79, 4.86, 5.86]) hoop(g, r, 16.75, 0.05, light(0xc6edff))
  for (let i = 0; i < 24; i++) {
    const rib = orbit(g, (tau * i) / 24)
    box(rib, nickel, 0, 16.86, 2.91, 0.086, 0.143, 3.5)
    box(rib, iron, 0, 16.78, 7.12, 0.24, 0.48, 4.9)
    box(rib, light(0x9ac4d9), 0, 16.52, 5.5, 0.051, 0.034, 1.01)
  }
}

function planterBase(g: T.Group) {
  const base = group(g, 0, floor, 0)
  for (const [r, y, h, c, taper] of [
    [planter, 0.105, 0.21, black, 0.99],
    [1.86, 0.26, 0.14, nickel, 0.92],
    [1.72, 0.5, 0.35, steel, 0.96],
    [1.77, 0.72, 0.14, black, 1.04],
    [1.84, 0.845, 0.12, iron, 0.95],
    [1.58, 0.926, 0.07, 0x271c26, 1],
  ] as const)
    rod(base, c, 0, y, 0, r / Math.cos(Math.PI / 8), h, 8, taper).rotation.y = Math.PI / 8
  for (let i = 0; i < 8; i++) {
    const face = orbit(base, (tau * i) / 8)
    box(face, black, 0, 0.5, 1.72, 1.21, 0.28, 0.09)
    for (let k = -5; k <= 5; k++) box(face, iron, k * 0.096, 0.52, 1.77, 0.036, 0.204, 0.045)
    for (const d of sides) {
      box(face, light(warm), d * 0.414, 0.71, 1.846, 0.29, 0.043, 0.032)
      box(face, steel, d * 0.634, 0.504, 1.744, 0.071, 0.52, 0.11)
    }
    if (i % 2 === 1) {
      const bulb = group(face, 0, 0.93, 1.51)
      bulb.rotation.x = -0.39
      rod(bulb, black, 0, 0, 0, 0.228, 0.221, 12)
      rod(bulb, nickel, 0, 0.116, 0, 0.197, 0.05, 12)
      rod(bulb, light(0xffb3c9), 0, 0.148, 0, 0.167, 0.029, 12)
    }
  }
}

function suspended(g: T.Group) {
  const random = randomSource(231)
  const cable = (path: T.Vector3[], r: number) => {
    const curve = new T.CatmullRomCurve3(path)
    part(g, new T.TubeGeometry(curve, 26, r, 6), 0x0e1118, 0, 0, 0)
  }
  for (const [r, y, h, n] of [
    [4.83, 6.41, 0.63, 48],
    [1.76, -1.65, 0.34, 32],
  ] as const) {
    for (let i = 0; i < n; i++) {
      const block = orbit(g, (i * tau) / n, r, y)
      const w = (r + 0.12) * 2 * Math.tan(Math.PI / n)
      box(block, black, 0, 0, 0, w, h, 0.3)
      box(block, 0x424451, 0, 0, 0.152, w * 0.963, h * 0.86, 0.04)
      for (const d of sides) {
        box(block, nickel, w * 0.4, d * h * 0.31, 0.177, 0.022, 0.022, 0.012)
      }
      if (i % 4 === 2) {
        for (const d of sides) {
          box(block, light(warm), 0, d * h * 0.097, 0.181, w * 0.48, h * 0.051, 0.02)
          box(block, light(0xcb633b), 0, d * h * 0.097, -0.157, w * 0.48, h * 0.049, 0.021)
        }
      }
    }
    for (const d of sides) hoop(g, r + 0.138, y + d * h * 0.48, 0.031, iron)
    hoop(g, r - 0.074, y - h * 0.505, 0.018, light(0xbd6451))
  }
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) * tau) / 12
    const top = radial(a, 5.3, 16.8),
      pin = radial(a, 4.83, 6.67)
    link(g, black, top, pin, i % 2 ? 0.052 : 0.036)
    link(g, steel, pin, pin.clone().setY(7.02), 0.106)
    if (i % 3 !== 1) cable([top, radial(a + 0.04, 4.6, 11), pin], 0.035)
  }
  // Keep the north/south sightlines open. The side bundles sag under their own weight.
  for (const hand of sides)
    for (const end of sides) {
      const a = hand * (Math.PI / 2 - end * 0.55)
      for (let j = 0; j < 6; j++) {
        const offset = 0.055 * j,
          angle = a + hand * offset
        const z = end * (4.6 + offset * 4)
        const start = new V(hand * (wallAt(z) - 1.2), 8.66, z)
        const hook = radial(angle, 4.85, 6.31)
        const sag = 1.52 + random() * 2.83
        cable(
          [
            start,
            new V(hand * (inside + 2.01 + offset), sag + 2, end * 5.12),
            new V(hand * (inside + 0.71 + offset), sag, end * (3.8 + offset)),
            hook,
          ],
          0.036 + (j % 3) * 0.022
        )
        if (j % 2 === 0) {
          const low = radial(angle, 1.79, -1.59)
          cable(
            [
              hook,
              radial(angle + 0.07, 4.48 + offset, 2.9),
              radial(angle, 3.68 + offset, -0.03 - random() * 0.61),
              radial(angle, 2.7, -1.09 - random() * 0.24),
              low,
            ],
            0.044 + j * 0.009
          )
          cable([low, radial(angle - 0.35, 1.47, -2.57), radial(angle - 0.57, 1.76, -3.26)], 0.075)
        }
      }
      cable(
        [
          new V(hand * (wall - 1.2), 13.26, end * 1.8),
          new V(hand * (inside + 1.32), 8.13, end * 2.7),
          new V(hand * 5.58, 5.58, end * 1.1),
          radial(hand * 1.58, 4.91, 6.27),
        ],
        0.11
      )
    }
}

/** Feather the shaft at grazing angles and towards the floor. */
function mist(g: T.Group) {
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 N,V;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        N=normalMatrix*normal;
        V=-p.xyz;
        vUv=uv;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec2 vUv;
      varying vec3 N,V;
      void main(){
        float f=abs(dot(normalize(V),normalize(N)));
        float u=6.283185*vUv.x;
        float streak=.86+.21*sin(u*19.)+.11*cos(u*51.)+.09*sin(u*71.);
        float y=vUv.y;
        gl_FragColor=vec4(.65,.83,1.,streak*f*f*(.33*pow(y,3.)+.19*y*y));
      }`,
  })
  mat.forceSinglePass = true
  part(g, new T.CylinderGeometry(4.32, 5.65, 19, 64, 1, true), mat, 0, 7.43, 0)
}

function pool(g: T.Group) {
  const mat = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, power: { value: 1 } },
    vertexShader: `
      varying vec2 xy;
      varying vec3 eye;
      void main(){
        xy=position.xy;
        eye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 xy;
      varying vec3 eye;
      uniform float time,power;
      void main(){
        vec3 v=normalize(eye);
        float r=length(xy), a=atan(xy.x,xy.y);
        float ripples=sin(57.*r+time*1.3+sin(a*9.))+sin(xy.y*82.+xy.x*4.+time*.7);
        float reflection=dot(normalize(v.xz),normalize(vec2(xy.x,-xy.y)));
        float glow=pow(max(0.,reflection),6.)*clamp(.58+ripples*.34,0.,1.);
        vec3 tint=mix(vec3(.027,.042,.072),vec3(.1,.17,.22),pow(1.-v.y,3.));
        tint+=power*vec3(.55,.09,.24)*glow;
        tint+=vec3(.51,.52,.62)*pow(max(0.,cos(a*8.+ripples*.28)),37.)*(.14+.52*glow);
        gl_FragColor=vec4(tint,1.);
      }`,
  })
  part(g, new T.RingGeometry(1.85, 2.625, 80), mat, 0, floor + 0.016, 0).rotation.x = -Math.PI / 2
  return mat.uniforms
}

function halos(g: T.Group) {
  const points: number[] = [],
    colors: number[] = []
  const add = (p: T.Vector3, color: number, intensity: number) => {
    points.push(p.x, p.y, p.z)
    colors.push(...new T.Color(color).multiplyScalar(intensity).toArray())
  }
  for (let j = 0; j < 4; j++) add(radial(((j + 0.5) * tau) / 4, 1.49, -2.63), 0xff548d, 0.82)
  for (let j = 0; j < 24; j++) {
    const a = (j * tau) / 24
    add(radial(a, 4.45, 16.36), 0xb9e9ff, 0.52)
    add(radial(a, 3.46, 1.69 + Math.sin(a * 5)), 0xff245c, 0.135)
    add(radial(a, 4.55, 6.02), 0xb94060, 0.044)
  }
  for (const s of sides)
    for (const z of [-6, 0, 6])
      for (const y of [6.7, 11.2, 15.7]) add(new V(s * (wallAt(z) - 0.5), y, z), 0xb4dfff, 0.46)
  for (const s of sides)
    for (const end of sides) {
      for (const dz of [waist + 1.5, (waist + lip) / 2, lip - 1.5]) {
        const y = (floor * (lip - dz)) / (lip - waist)
        add(new V(s * (inside + 0.19), y + 0.12, end * dz), 0xff8c3c, 0.16)
      }
      add(new V(s * 3.11, 6.66, end * 15.26), 0xacd9ff, 0.55)
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const mat = new T.PointsMaterial({
    map: haze,
    vertexColors: true,
    size: 4.2,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  g.add(new T.Points(geo, mat))
  return mat
}

export class Arboretum {
  private readonly mid: number
  private readonly root: T.Group
  private windows!: T.MeshBasicMaterial
  private flowers!: T.MeshBasicMaterial
  private petals!: (t: number) => void
  private water!: T.ShaderMaterial['uniforms']
  private bloom!: T.PointsMaterial
  private powerAt?: number

  constructor(parent: T.Group, private readonly room: Room) {
    this.mid = room.entryZ - half
    this.root = group(parent, 0, 0, this.mid)
  }

  *build() {
    const signs = new Signs()
    const walk = group(this.root)
    plaza(walk)
    ramps(walk, this.room, this.mid)
    batch(walk, shade)
    yield walk
    const shell = group(this.root)
    perimeter(shell, signs, 0)
    skylight(shell)
    batch(shell, shade)
    yield shell
    const tiers = group(this.root)
    for (let i = 1; i <= 3; i++) perimeter(tiers, signs, i)
    batch(tiers, shade)
    for (const mesh of tiers.children)
      if (mesh instanceof T.Mesh && mesh.material instanceof T.MeshBasicMaterial) {
        this.windows = mesh.material = mesh.material.clone()
      }
    signs.build(tiers)
    yield tiers
    const tree = group(this.root)
    planterBase(tree)
    this.flowers = blossom(tree)
    batch(tree, shade)
    yield tree
    const rig = group(this.root)
    suspended(rig)
    batch(rig, shade)
    yield rig
    const air = group(this.root)
    this.water = pool(air)
    this.petals = fallingPetals(air)
    this.bloom = halos(air)
    mist(air)
    yield air
  }

  update(t: number, lights: T.PointLight[], power: boolean) {
    if (power) this.powerAt ??= t
    const f = this.powerAt === undefined ? 0 : T.MathUtils.smoothstep(t - this.powerAt, 0, 1.6)
    this.windows.color.setScalar(0.65 + 0.78 * f)
    this.flowers.color.setRGB(1.05 + 0.27 * f, 0.86 + 0.27 * f, 0.92 + 0.27 * f)
    this.bloom.opacity = 0.72 + 0.52 * f
    this.water.time!.value = t
    this.water.power!.value = 0.85 + f * 0.52
    this.petals(t)
    const [pink, sky, exit] = lights
    if (pink) {
      pink.position.set(0, 1.44, this.mid - 0.45)
      pink.color.setHex(0xff3877)
      pink.intensity = 46 + f * 43
      pink.distance = 11
    }
    if (sky) {
      sky.position.set(0, 11.5, this.mid)
      sky.color.setHex(0xb6dfff)
      sky.intensity = 129 + f * 64
      sky.distance = 19
    }
    if (exit) {
      exit.position.set(0, 2.63, this.mid - half + 3.36)
      exit.color.setHex(0x89e6f2)
      exit.intensity = 12
      exit.distance = 11
    }
  }
}
