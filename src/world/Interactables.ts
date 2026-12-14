import * as T from 'three'
import type { EventBus } from '../core/EventBus'
import type { Actions, Player } from '../game/Player'
import { stasisDuration, stasisScale } from '../game/Stasis'
import { box, cyan, group, rubber } from '../graphics/Materials'
import { arcGate, relay, sideHatch, terminal } from '../graphics/meshes/DeviceMesh'
import { boundary, clearance, floorHeight } from '../physics/Collision'
import type { Room } from './LevelTypes'

/** One owner per revealed room. Invisible proxies are used by all combat traces. */
export class Interactables {
  readonly targets: T.Object3D[] = []
  readonly solids: T.Box3[] = []
  private readonly fuses = new Map<T.Object3D, T.Group>()
  private readonly terminals: { position: T.Vector3; activate: () => void; used: boolean }[] = []
  private readonly gates: {
    target: T.Mesh
    phase: number
    remaining: number
    animate: ReturnType<typeof arcGate>
    contact: boolean
  }[] = []
  private hatch?: { leaf: T.Group; strip: T.MeshBasicMaterial; bounds: T.Box3; progress: number }
  sideUnlocked = false
  exitLocked = false
  power = false

  constructor(parent: T.Group, room: Room, private readonly bus: EventBus) {
    const proxy = (g: T.Group, y: number, w: number, h: number, d: number, solid = false) => {
      const mesh = box(g, rubber, 0, y, 0, w, h, d)
      mesh.visible = false
      mesh.updateWorldMatrix(true, false)
      this.targets.push(mesh)
      if (solid) this.solids.push(boundary(new T.Box3().setFromObject(mesh)))
      return mesh
    }
    if (room.sideRoom) {
      const { side, doorZ } = room.sideRoom
      const g = group(parent, side * (room.width / 2 - 0.56), 0, doorZ)
      g.rotation.y = (-side * Math.PI) / 2
      const door = sideHatch(g)
      proxy(door.leaf, 1.37, 2.28, 2.74, 0.24, true)
      this.hatch = { ...door, bounds: this.solids.at(-1)!, progress: 0 }
    }
    for (const device of room.devices) {
      const [x, z] = device.at
      const g = group(parent, x, floorHeight(x, z, room.surfaces), z)
      g.rotation.y = device.yaw
      if (device.kind === 'fuse') {
        this.fuses.set(proxy(g, 1.62, 1.07, 1.29, 0.51), relay(g))
      } else if (device.kind === 'console') {
        const finish = terminal(g, device.link, room.kind === 'arboretum')
        proxy(g, 0.96, 1.1, 1.92, 0.31, true)
        if (device.link === 'exit') this.exitLocked = true
        this.terminals.push({
          // Aim at the screen face so the diagonal garden console's own AABB doesn't occlude it.
          position: g.localToWorld(new T.Vector3(0, 1.43, room.kind === 'arboretum' ? 0.15 : 0)),
          used: false,
          activate: () => {
            finish()
            if (device.link === 'exit') this.exitLocked = false
            else if (device.link === 'side') this.sideUnlocked = true
            else this.power = true
          },
        })
      } else {
        for (const s of [-1, 1]) proxy(group(g, s * 1.56), 1.57, 0.38, 3.14, 0.65, true)
        this.gates.push({
          phase: 0,
          remaining: 0,
          contact: false,
          animate: arcGate(g),
          target: proxy(g, 1.49, 2.92, 2.98, 0.32),
        })
      }
    }
  }

  shoot(target: T.Object3D) {
    const fuse = this.fuses.get(target)
    if (!fuse) return false
    fuse.visible = false
    this.fuses.delete(target)
    this.targets.splice(this.targets.indexOf(target), 1)
    this.sideUnlocked = true
    this.bus.emit('fuse')
    return true
  }

  freeze(target: T.Object3D) {
    const gate = this.gates.find((g) => g.target === target)
    if (!gate) return
    gate.remaining = stasisDuration
    gate.animate(gate.phase, true)
    this.bus.emit('stasisHit')
  }

  update(dt: number, p: Player, actions: Actions, boxes: readonly T.Box3[]) {
    if (actions.collect) {
      const eye = p.position.clone()
      eye.y += 1.43
      for (const t of this.terminals) {
        const d = eye.distanceTo(t.position)
        if (t.used || d > 2.27 || clearance(eye, t.position, boxes) < d - 0.6) continue
        t.used = true
        actions.collect = false
        t.activate()
        this.bus.emit('console')
        break
      }
    }
    const h = this.hatch
    if (h && this.sideUnlocked && h.progress < 1) {
      if (!h.progress) this.bus.emit('bulkhead')
      h.progress = Math.min(1, h.progress + dt * 1.36)
      h.strip.color.setHex(cyan)
      h.leaf.position.y = h.progress * 2.84
      h.bounds.min.y = h.leaf.position.y
      h.bounds.max.y = h.leaf.position.y + 2.74
      h.leaf.updateWorldMatrix(true, true)
    }
    for (const gate of this.gates) {
      const slowed = Math.min(dt, gate.remaining)
      gate.phase += dt - slowed + slowed * stasisScale
      gate.remaining -= slowed
      const safe = gate.remaining > 0
      gate.animate(gate.phase, safe)
      gate.target.position.y = safe ? 2.79 : 1.49
      gate.target.scale.y = safe ? 0.45 : 2.98
      gate.target.updateWorldMatrix(true, false)
      const dz = Math.abs(p.position.z - gate.target.parent!.position.z)
      const contact = !safe && dz < 0.37
      if (contact && !gate.contact) {
        p.damage(40)
        this.bus.emit('arc')
      }
      gate.contact = contact
    }
  }
}
