import * as T from 'three'
import {
  batch,
  box,
  bronze,
  canvasMap,
  cyan,
  group,
  glow,
  iron,
  panel,
  plate,
  rubber,
  trim,
} from '../Materials'
import { exitZ, sectorLabel, socket, type Room } from '../../world/LevelTypes'

export function stencil(value: string, color: string, aspect: number, lit = true) {
  const map = canvasMap(Math.round(128 * aspect), 128, (c) => {
    c.fillStyle = color
    c.font = 'bold 100px Bahnschrift, "Arial Narrow", sans-serif'
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    c.fillText(value, c.canvas.width / 2, 69, c.canvas.width - 8)
  })
  return lit
    ? new T.MeshBasicMaterial({ map, alphaTest: 0.45 })
    : new T.MeshPhongMaterial({ map, alphaTest: 0.45, flatShading: true })
}

export class Bulkhead {
  readonly root: T.Group
  private readonly leaves: T.Group[] = []
  private readonly strips = new T.MeshBasicMaterial()
  private readonly override: T.Mesh
  private readonly warning: T.Mesh
  private readonly ready: T.Mesh
  private readonly halos: T.Sprite[] = []
  private lastOpen = -1

  constructor(parent: T.Group, room: Room, private readonly rear = false) {
    const g = (this.root = group(parent, 0, 0, rear ? room.entryZ - 0.025 : exitZ(room)))
    if (rear) g.rotation.y = Math.PI
    const { width: w, height: h } = room
    const { halfWidth: a, height: y, thickness } = socket
    const frame = group(g)
    const width = w / 2 - a
    box(frame, iron, 0, (h + y) / 2, 0, w, h - y, thickness)
    box(frame, rubber, 0, y + 0.37, 0.215, 3.9, 0.69, 0.14)
    for (const s of [-1, 1]) {
      box(frame, iron, s * (a + width / 2), y / 2, 0, width, y, thickness)
      box(frame, rubber, s * (a + 0.18), y / 2, 0.22, 0.41, y, 0.32)
      box(frame, trim, s * (a + 0.32), y / 2, 0.38, 0.08, y, 0.05)
      for (let j = 0; j < 6; j++) {
        box(frame, 0x8b5e42, s * (a + 0.18), 0.21 + j * 0.18, 0.397, 0.21, 0.063, 0.02).rotation.z = -s * 0.42
      }
      this.halos.push(glow(g, cyan, s * (a + 0.1), 2.03, 0.45, 1.21, 3.38, 0.29))
      box(g, this.strips, s * (a + 0.1), 2.03, 0.404, 0.075, 1.81, 0.02)
      box(g, this.strips, s * 1.4, 0.012, 0.62, 0.053, 0.015, 1.16)
      const leaf = group(g, (s * a) / 2, y / 2, 0)
      box(leaf, rubber, 0, 0, 0, a, y, 0.28)
      plate(leaf, 0x596161, 0, 0, 0.145, a - 0.075, y - 0.12, 0.046)
      plate(leaf, 0x323b3c, 0, 0, 0.18, a * 0.75, y * 0.84, 0.032)
      for (const dir of [-1, 1]) {
        box(leaf, trim, dir * a * 0.39, 0, 0.19, 0.023, y * 0.75, 0.034)
        for (let j = 0; j < 4; j++) box(leaf, rubber, 0, dir * (0.84 + j * 0.083), 0.204, 0.77, 0.041, 0.044)
      }
      box(leaf, trim, -s * 0.78, 0, 0.182, 0.037, 2.8, 0.03)
      box(leaf, rubber, -s * 0.69, 0, 0.177, 0.095, 2.68, 0.044)
      for (const i of [-1, 1]) {
        box(leaf, rubber, 0, i * 0.57, 0.212, 1.21, 0.032, 0.031)
        for (let j = 0; j < 4; j++)
          box(leaf, bronze, -s * 0.69, i * (0.75 + j * 0.145), 0.207, 0.098, 0.065, 0.02).rotation.z =
            -s * 0.41
        box(leaf, trim, s * 0.67, i * 0.655, 0.21, 0.23, 0.26, 0.078)
        box(leaf, iron, s * 0.67, i * 0.655, 0.26, 0.14, 0.145, 0.028)
        for (let j = -1; j <= 1; j++)
          box(
            leaf,
            j === -1 ? 0xb28058 : 0x85928f,
            s * j * 0.29,
            i * 0.13,
            0.21,
            0.122,
            0.35,
            0.034
          ).rotation.z = s * i * 0.65
      }
      batch(leaf)
      this.leaves.push(leaf)
    }
    batch(frame)
    const head = sectorLabel(room.id)
    panel(g, stencil(head, rear ? '#65807f' : '#c3d9d7', 3.45), 0, y + 0.39, 0.302, 1.44, 0.43)
    this.override = panel(g, stencil('BALCONY CONSOLE', '#ffbc6d', 8.4), 0, y + 0.132, 0.302, 2.35, 0.234)
    this.warning = panel(g, stencil('QUARANTINE', '#ff9365', 6.9), 0, y + 0.132, 0.302, 1.87, 0.226)
    this.ready = panel(
      g,
      stencil(rear ? 'SEALED' : 'E   /   OPEN', rear ? '#637172' : '#91eadf', 5.6),
      0,
      y + 0.132,
      0.302,
      1.2,
      0.215
    )
    this.set(rear ? 1 : 0, false, 0)
    // These doors never lock or flash. Bake their four constant strip lights together.
    if (room.kind === 'arboretum') batch(g)
  }

  set(open: number, locked: boolean, t: number, override = false) {
    this.override.visible = override
    this.warning.visible = locked && !override
    this.ready.visible = !locked && open < 0.05
    this.strips.color.setHex(this.rear ? 0x344348 : locked ? 0xff632c : cyan)
    if (locked) this.strips.color.multiplyScalar(0.64 + 0.32 * Math.sin(t * 6))
    for (const halo of this.halos) {
      halo.visible = !this.rear
      halo.material.color.copy(this.strips.color)
    }
    if (this.lastOpen === open) return
    this.lastOpen = open
    this.leaves.forEach((leaf, i) => {
      leaf.position.x = (i ? 1 : -1) * socket.halfWidth * (0.5 + open)
      leaf.updateWorldMatrix(true, true)
    })
  }
}
