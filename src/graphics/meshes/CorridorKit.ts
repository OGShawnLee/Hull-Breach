import * as T from 'three'
import { indexSurface } from '../../physics/Collision'
import { exitZ, type Crate, type Level } from '../../world/LevelTypes'
import { generateSupplies } from '../../world/Supplies'
import { supplyCase } from './SupplyMesh'
import {
  amber,
  batch,
  box,
  bronze,
  canvasMap,
  cyan,
  glow,
  group,
  iron,
  light,
  panel,
  part,
  plate,
  randomSource,
  rod,
  rubber,
  stain,
  trim,
} from '../Materials'

const pale = 0xb5d6d3
const dark = 0x2c3130
const V = T.Vector3

function label(text: string, color: string, aspect: number, bright = false) {
  const map = canvasMap(Math.round(128 * aspect), 128, (c) => {
    c.fillStyle = color
    c.font = 'bold 106px Impact, "Arial Narrow", sans-serif'
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    c.fillText(text, c.canvas.width / 2, 68, c.canvas.width - 5)
  })
  return bright
    ? new T.MeshBasicMaterial({ map, alphaTest: 0.45 })
    : new T.MeshPhongMaterial({ map, alphaTest: 0.45, flatShading: true })
}

function cargo(parent: T.Group, crate: Crate) {
  const {
    center: [x, z],
    size: [w, h, d],
  } = crate
  const g = group(parent, x, 0, z)
  const shell = 0x677171
  box(g, dark, 0, h / 2, 0, w - 0.05, h - 0.04, d - 0.05)
  for (const s of [-1, 1]) {
    const face = group(g, 0, h / 2, s * (d / 2 - 0.04))
    face.rotation.y = s < 0 ? Math.PI : 0
    plate(face, shell, 0, 0, 0, w * 0.88, h * 0.79, 0.08)
    plate(face, rubber, 0, 0, 0.045, w * 0.56, h * 0.47, 0.023)
    plate(face, iron, 0, 0, 0.06, w * 0.51, h * 0.41, 0.025)
    for (let i = -1; i <= 1; i++) box(face, dark, 0, i * 0.09, 0.075, w * 0.34, 0.038, 0.02)
    for (const side of [-1, 1]) {
      box(face, bronze, side * w * 0.36, 0, 0.04, w * 0.056, h * 0.88, 0.047)
      box(g, iron, s * w * 0.44, h / 2, side * d * 0.44, w * 0.125, h, d * 0.135)
      box(g, shell, s * (w / 2 - 0.018), h / 2, side * d * 0.23, 0.085, h * 0.83, 0.1)
      for (const y of [h * 0.085, h * 0.915]) {
        box(g, trim, s * w * 0.435, y, side * d * 0.435, w * 0.14, h * 0.135, d * 0.15)
      }
    }
    box(g, iron, 0, h * 0.95, s * d * 0.38, w, 0.11, d * 0.24)
    box(face, light(0xc98961), 0, h * 0.33, 0.05, 0.19, 0.035, 0.02)
  }
  stain(g, 0x000000, 0, 0, w * 2.2, d * 2.2)
  batch(g)
  return g
}

type SupplyMesh = ReturnType<typeof supplyCase>

const spill = canvasMap(128, 256, (c) => {
  for (let y = 0; y < 256; y++) {
    const f = y / 256
    const radius = 26 + f * 38
    const gradient = c.createLinearGradient(64 - radius, 0, 64 + radius, 0)
    gradient.addColorStop(0, '#fff0')
    gradient.addColorStop(0.24, '#ffffffa0')
    gradient.addColorStop(0.5, 'white')
    gradient.addColorStop(0.76, '#ffffffa0')
    gradient.addColorStop(1, '#fff0')
    c.fillStyle = gradient
    c.globalAlpha = (1 - f) ** 1.85
    c.fillRect(0, y, 128, 1)
  }
})

const reflectedLight = canvasMap(128, 512, (c) => {
  const rand = randomSource(561)
  for (let y = 0; y < 512; y++) {
    const f = 1 - y / 512
    const width = 12 + rand() * 56 * (1 - f)
    const x = 64 + (rand() - 0.5) * 28
    const gradient = c.createLinearGradient(x - width, 0, x + width, 0)
    gradient.addColorStop(0, '#fff0')
    gradient.addColorStop(0.5, 'white')
    gradient.addColorStop(1, '#fff0')
    c.fillStyle = gradient
    c.globalAlpha = (rand() ** 3 * 0.86 + 0.14) * f
    c.fillRect(0, y, 128, 1 + rand() * 2)
  }
})

function reflection(g: T.Group, x: number, z: number, color: number, length: number) {
  const mat = new T.MeshBasicMaterial({
    color,
    map: reflectedLight,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    opacity: 0.3,
  })
  panel(g, mat, x, 0.014, z + length / 2, 1.9, length).rotation.x = -Math.PI / 2
}

function flooring(g: T.Group, a: number, l: number, index: number) {
  box(g, rubber, 0, -0.13, 0, a * 2, 0.18, l)
  for (let j = 0; j < 4; j++) {
    const z = ((j - 1.5) * l) / 4
    box(g, j % 2 ? 0x4c504e : 0x434746, 0, -0.052, z, 2.72, 0.1, l / 4 - 0.018)
    for (const s of [-1, 1]) {
      box(g, iron, s * 2.58, -0.058, z, 1.94, 0.11, l / 4 - 0.025)
      box(g, dark, s * 1.2, 0, z, 0.115, 0.008, 0.32)
      box(g, trim, s * 1.18, 0.006, z, 0.027, 0.005, 0.23)
      box(g, rubber, s * 2.73, 0, z, 0.035, 0.009, l / 4)
      if (j % 2 === 0) box(g, 0x89583d, s * 1.79, 0, z, 0.085, 0.01, l / 4 - 0.03)
      for (let i = 0; i < 5; i++) box(g, iron, s * 1.49, -0.016, z + ((i - 2) * l) / 20, 0.22, 0.024, 0.064)
    }
  }
  for (const s of [-1, 1]) {
    for (const x of [1.38, 1.61, 2.79]) box(g, trim, s * x, -0.01, 0, 0.039, 0.024, l)
    for (let j = 0; j < 3; j++) {
      const rail = box(g, 0x8b563c, s * 2.23, 0.004, 1.12 + j * 0.21, 0.51, 0.01, 0.11)
      rail.rotation.y = -s * 0.44
    }
    box(g, light(index % 3 === 0 ? amber : pale), s * 2.89, 0.006, 0, 0.047, 0.012, 0.68)
    if (index % 2 === 1) box(g, light(0x9c5439), s * 1.49, 0.004, 1.05, 0.11, 0.012, 0.25)
  }
}

function rib(g: T.Group, x: number, h: number, z: number, s: number, warm: boolean) {
  const r = group(g, s * x, 0, z)
  r.scale.x = -s
  box(r, rubber, 0.15, h / 2, 0, 0.76, h, 0.52)
  box(r, iron, 0.27, h / 2, 0, 0.69, h - 0.05, 0.35)
  box(r, dark, 0.42, 1.94, 0, 0.435, 1.94, 0.22)
  box(r, trim, 0.65, 2.23, 0, 0.028, 1.04, 0.1)
  for (const y of [0.64, 1.1, 2.84, 3.25]) {
    box(r, iron, 0.49, y, 0, 0.42, 0.2, 0.47)
    box(r, bronze, 0.71, y, 0, 0.025, 0.11, 0.4)
  }
  for (const high of [false, true]) {
    const a = group(r, high ? 0.99 : 0.64, high ? h - 0.76 : 0.46, 0)
    a.rotation.z = high ? -0.785 : 0.785
    const length = high ? 2.18 : 1.3
    box(a, rubber, 0, 0, 0, 0.53, length, 0.58)
    box(a, iron, 0.03, 0, 0, 0.59, length, 0.46)
    box(a, trim, 0.27, 0, 0, 0.105, length * 0.86, 0.51)
    box(a, dark, 0.21, 0, 0.25, 0.2, length * 0.62, 0.035)
    if (!high || warm) {
      box(a, light(warm ? 0xa16647 : 0x799d98), 0.34, 0, 0, 0.04, length * 0.51, 0.085)
    }
  }
}

function pipes(g: T.Group, s: number, a: number, h: number, l: number) {
  for (let j = 0; j < 5; j++) {
    const x = s * (a - 0.23)
    const y = j < 3 ? 0.49 + j * 0.21 : h - 1.31 + (j - 3) * 0.31
    const radius = j === 4 ? 0.18 : 0.092
    rod(g, j === 1 || j === 3 ? bronze : iron, x, y, 0, radius, l).rotation.x = Math.PI / 2
    for (const z of [-1.24, 0.84]) rod(g, trim, x, y, z, radius + 0.026, 0.1).rotation.x = Math.PI / 2
  }
  for (let j = 0; j < 3; j++) {
    const x = s * (0.98 + j * 0.29)
    rod(g, j === 2 ? bronze : iron, x, h - 0.17, 0, 0.11, l).rotation.x = Math.PI / 2
  }
}

function cable(g: T.Group, s: number, h: number, depth: number, offset: number) {
  const start = new V(s * 2, h - 0.46, 1.8)
  const end = new V(s * 0.53 + offset, h - 0.24, -1.86)
  const mid = new V(s * 1.71 + offset, h - depth, 0.5)
  const path = new T.CatmullRomCurve3([start, mid, end])
  part(g, new T.TubeGeometry(path, 14, 0.019, 5, false), 0x10141b, 0, 0, 0)
}

interface Luminaire {
  at: T.Vector3
  color: number
  bulb: T.MeshBasicMaterial
  halo: T.Sprite
  mist: T.MeshBasicMaterial
  warm: boolean
}

export class CorridorKit {
  readonly root = new T.Group()
  readonly targets: T.Object3D[] = []
  readonly supplies: SupplyMesh[]
  private readonly signs: T.Mesh[] = []
  private readonly doors: T.Group[] = []
  private readonly sections: T.Group[] = []
  private readonly props: T.Group[] = []
  private readonly fixtures: Luminaire[] = []
  private readonly lights = Array.from({ length: 3 }, () => new T.PointLight(0xffffff, 0, 7, 1.7))
  private readonly doorLight = new T.PointLight(amber, 6, 5)
  private readonly unlockedSign = label('EXIT   >>', '#9affff', 4.2, true)
  private readonly lockedSign = label('LOCKED', '#d38766', 4.2, true)
  private readonly indicator = new T.MeshBasicMaterial({ color: amber })
  private readonly deck: T.Material
  private readonly airlockZ: number
  private open = 0

  constructor(private readonly level: Level) {
    this.airlockZ = exitZ(level)
    this.deck = label(level.deck, '#c7cac4', 1.32)
    for (let i = 0; i < level.bays; i++) this.bay(i)
    for (const c of level.crates) this.props.push(cargo(this.root, c))
    const { width: w, height: h, entryZ: z } = level
    box(this.root, dark, 0, h / 2, z, w, h, 0.3)
    this.airlock()
    this.root.add(...this.lights)
    this.root.updateMatrixWorld(true)
    this.root.traverse((obj) => {
      if (obj instanceof T.Mesh && !obj.material.transparent) {
        obj.geometry.computeBoundingBox()
        indexSurface(obj)
        this.targets.push(obj)
      }
    })
    this.supplies = generateSupplies(level).map((data) => supplyCase(this.root, data))
    for (const item of this.supplies) this.setSupply(item, true)
  }

  setSupply(item: SupplyMesh, intact: boolean) {
    item.root.visible = intact
    item.root.updateWorldMatrix(true, true)
    const i = this.targets.indexOf(item.target)
    if (intact && i < 0) this.targets.push(item.target)
    if (!intact && i >= 0) this.targets.splice(i, 1)
  }

  reset() {
    this.open = 0
    this.doors.forEach((door, i) => {
      door.position.x = i ? 0.95 : -0.95
      door.updateWorldMatrix(true, true)
    })
  }

  private bay(i: number) {
    const { bayLength: l, height: h, width, emergencyBays, entryZ } = this.level
    const warm = emergencyBays.includes(i)
    const z = entryZ - (i + 0.5) * l
    const a = width / 2
    const g = group(this.root, 0, 0, z)
    this.sections.push(g)
    flooring(g, a, l, i)
    box(g, dark, 0, h, 0, width, 0.23, l)
    box(g, iron, 0, h - 0.21, l / 2, width, 0.36, 0.45)
    box(g, rubber, 0, h - 0.25, l / 2, width, 0.38, 0.22)
    for (const s of [-1, 1]) {
      box(g, dark, s * a, h / 2, 0, 0.16, h, l)
      pipes(g, s, a, h, l)
      rib(g, a, h, l / 2, s, warm)
      for (const dz of [-0.78, 0.78]) {
        const tile = plate(g, i % 3 === 1 ? 0x62696a : iron, s * (a - 0.12), 2.08, dz, 1.41, 1.88, 0.19)
        tile.rotation.y = (-s * Math.PI) / 2
        for (const y of [1.3, 2.85]) box(g, dark, s * (a - 0.23), y, dz, 0.048, 0.057, 1.1)
        if (dz > 0 && i % 3 === 1) {
          panel(g, this.deck, s * (a - 0.23), 2.13, dz, 1.33, 1.08).rotation.y = (-s * Math.PI) / 2
        } else {
          for (let j = 0; j < 5; j++) box(g, rubber, s * (a - 0.23), 2.46 - j * 0.12, dz, 0.06, 0.075, 0.78)
        }
      }
      box(g, rubber, s * (a - 0.34), 2.11, -1.36, 0.25, 1.96, 0.32)
      box(g, trim, s * (a - 0.48), 2.11, -1.36, 0.08, 1.62, 0.22)
      box(g, light(warm ? 0x995339 : 0x618380), s * (a - 0.53), 2.15, -1.36, 0.055, 1.35, 0.1)
      if (i % 2 === 1 || i === 0) {
        glow(g, warm ? 0xb76744 : 0x87b4b2, s * (a - 0.64), 2.15, -1.28, 2.7, 3.9, 0.48)
        reflection(g, s * 2.56, -1.36, warm ? amber : cyan, 4.6)
      }
      if ((s < 0 && i % 3 === 1) || (s > 0 && i % 4 === 2)) {
        cable(g, s, h, 1.67, -0.16)
        cable(g, s, h, 1.44, -0.09)
        cable(g, s, h, 0.98, 0.17)
      }
    }
    const color = warm ? 0xc17754 : 0x9ac5c4
    const y = h - 0.53
    box(g, rubber, 0, y + 0.17, 0, 2.31, 0.32, 0.84)
    box(g, trim, 0, y + 0.04, 0, 2.17, 0.08, 0.71)
    const bulb = new T.MeshBasicMaterial({ color })
    for (const off of [-0.17, 0.17]) {
      const strip = box(g, bulb, 0, y, off, 1.92, 0.054, 0.17)
      strip.userData.dynamic = true
    }
    const halo = glow(g, color, 0, y - 0.12, 0, 4.2, 2, 0.6)
    const mist = new T.MeshBasicMaterial({
      color,
      map: spill,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
    })
    mist.forceSinglePass = true
    panel(g, mist, 0, y / 2, 0, 5.6, y)
    this.fixtures.push({ at: new V(0, y - 0.33, z), color, bulb, halo, warm, mist })
    reflection(g, 0, -0.5, color, 5.2)
    batch(g, (p, c) => {
      const side = Math.abs(p.x)
      const f = 0.36 + 0.64 * Math.max(0, 1 - Math.abs(p.z) / 2.42)
      const edge = side > a - 0.6 && p.y < 1.15 ? 0.51 : 1
      c.multiplyScalar(f * edge)
      const amount = Math.max(0, 1 - Math.abs(p.z + 1.36) * 0.52) * Math.min(1, side / 3)
      if (warm) {
        c.r *= 1 + amount * 2.2
        c.g *= 1 - amount * 0.44
        c.b *= 1 - amount * 0.74
      } else {
        c.g *= 1 + amount * 0.62
        c.b *= 1 + amount * 0.64
      }
    })
  }

  private airlock() {
    const g = group(this.root, 0, 0, this.airlockZ)
    this.props.push(g)
    const { width: w, height: h } = this.level
    const chamber = group(g, 0, 0, -2.45)
    box(chamber, dark, 0, -0.11, 0, 3.96, 0.2, 5)
    box(chamber, iron, 0, 3.37, 0, 3.96, 0.16, 5)
    box(chamber, dark, 0, 1.72, -2.5, 4.1, 3.66, 0.25)
    plate(chamber, trim, 0, 1.62, -2.27, 3.31, 3.12, 0.21)
    plate(chamber, dark, 0, 1.62, -2.13, 2.92, 2.84, 0.12)
    for (const s of [-1, 1]) {
      box(chamber, iron, s * 1.97, 1.64, 0, 0.2, 3.31, 5)
      box(chamber, light(cyan), s * 1.41, 0.015, 0, 0.074, 0.027, 4.89)
      for (let i = 0; i < 4; i++) {
        const z = 1.37 - i * 1.035
        box(chamber, trim, s * 1.81, 1.68, z, 0.14, 3.26, 0.22)
        box(chamber, light(pale), s * 1.67, 1.74, z, 0.075, 2.35, 0.12)
        box(chamber, rubber, 0, 0, z, 2.57, 0.018, 0.047)
      }
      for (let i = 0; i < 3; i++)
        box(chamber, light(cyan), s * 0.84, 1.48 + i * 0.26, -2.03, 0.55, 0.09, 0.038).rotation.z = -s * 0.37
    }
    batch(chamber)
    glow(chamber, cyan, 0, 2.91, -0.53, 4.3, 3.46, 0.66)
    glow(chamber, cyan, 0, 0.13, 0.18, 3.44, 1.53, 0.62)
    panel(chamber, label(this.level.deck, '#aeffff', 1.28, true), 0, 1.69, -2.03, 1.13, 0.91)
    for (const s of [-1, 1]) {
      const door = group(g, s * 0.95, 1.65, 0)
      box(g, dark, s * (w / 4 + 0.95), h / 2, 0, w / 2 - 1.9, h, 0.3)
      box(g, iron, s * 2.05, 1.72, 0.14, 0.31, 3.45, 0.42)
      box(g, this.indicator, s * 1.95, 1.68, 0.37, 0.053, 2.98, 0.04)
      box(door, iron, 0, 0, 0, 1.89, 3.29, 0.27)
      plate(door, 0x68757a, 0, 0, 0.141, 1.53, 2.83, 0.086)
      for (let i = -1; i <= 1; i++)
        box(door, dark, -s * 0.12, i * 0.51, 0.195, 0.68, 0.21, 0.02).rotation.z = -s * 0.53
      batch(door)
      this.doors.push(door)
    }
    box(g, dark, 0, (h + 3.3) / 2, 0, w, h - 3.3, 0.54)
    box(g, rubber, 0, 3.73, 0.34, 3.8, 0.77, 0.15)
    this.signs.push(panel(g, this.lockedSign, 0, 3.74, 0.43, 2.42, 0.57))
    this.doorLight.position.set(0, 2, this.airlockZ + 1.12)
  }

  update(t: number, dt: number, camZ: number, unlocked: boolean) {
    this.open = unlocked ? Math.min(1, this.open + dt * 0.72) : 0
    this.doors.forEach((d, i) => {
      d.position.x = (i ? 1 : -1) * (0.95 + this.open * 1.82)
    })
    for (const sign of this.signs) sign.material = unlocked ? this.unlockedSign : this.lockedSign
    this.doorLight.color.setHex(unlocked ? cyan : amber)
    this.doorLight.position.z = this.airlockZ + 1.12 - this.open * 3.16
    this.doorLight.intensity = 6 + this.open * 11
    this.indicator.color.copy(this.doorLight.color)
    const center = Math.floor((this.level.entryZ - camZ) / this.level.bayLength)
    const first = Math.max(0, Math.min(this.fixtures.length - this.lights.length, center - 1))
    // Skip distant scenery hidden in fog. Leave collision and ray targets intact.
    for (const prop of this.props) prop.visible = Math.abs(prop.position.z - camZ) < 32
    this.fixtures.forEach((f, i) => {
      const distance = Math.abs(f.at.z - camZ)
      this.sections[i]!.visible = distance < 31
      f.mist.visible = distance < 19 && distance > 1.4
      f.halo.visible = distance < 24
      const time = t + i * 19
      const flicker = Math.sin(time * 1.6) > 0.89 && Math.sin(time * 44) > 0.22
      const intensity = flicker ? 0.04 : i % 4 === 2 ? 0.03 : f.warm ? 0.56 + 0.18 * Math.sin(time * 4) : 0.82
      f.halo.material.opacity = intensity * 0.66
      f.mist.opacity =
        intensity *
        0.153 *
        T.MathUtils.smoothstep(distance, 1.4, 4.5) *
        (1 - T.MathUtils.smoothstep(distance, 14, 19))
      f.bulb.color.setHex(f.warm ? 0xe69568 : pale).multiplyScalar(intensity)
      const lamp = this.lights[i - first]
      if (lamp) {
        if (camZ < this.airlockZ + 6 && lamp === this.lights[0]) {
          lamp.position.copy(this.doorLight.position)
          lamp.color.copy(this.doorLight.color)
          lamp.intensity = this.doorLight.intensity
          return
        }
        lamp.position.copy(f.at)
        lamp.color.setHex(f.color)
        lamp.intensity = (f.warm ? 5.2 : 8.4) * intensity
      }
    })
  }
}
