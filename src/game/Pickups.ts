import * as T from 'three'
import type { EventBus } from '../core/EventBus'
import { box, bronze, iron, trim } from '../graphics/Materials'
import { pickup } from '../graphics/meshes/SupplyMesh'
import type { CorridorKit } from '../graphics/meshes/CorridorKit'
import { clearance, crateBounds, setObstacle } from '../physics/Collision'
import type { PickupKind } from '../world/LevelTypes'
import type { Enemy } from './Enemy'
import type { Actions, Player } from './Player'

function fragment(scene: T.Scene, i: number) {
  const mesh = box(
    scene,
    i % 3 === 0 ? bronze : i % 2 ? iron : trim,
    0,
    0,
    0,
    0.08 + Math.random() * 0.2,
    0.04,
    0.16
  )
  mesh.visible = false
  return { mesh, velocity: new T.Vector3(), life: 0 }
}

/** Each source drops once per run. Keep the same mesh, target array and bounds across restarts. */
export class Pickups {
  private readonly cases
  private readonly drops: ReturnType<typeof pickup>[] = []
  private readonly debris: ReturnType<typeof fragment>[] = []
  private readonly forward = new T.Vector3()
  private readonly delta = new T.Vector3()
  private readonly foot = new T.Vector3()

  constructor(
    private readonly scene: T.Scene,
    private readonly corridor: CorridorKit,
    private readonly boxes: T.Box3[],
    private readonly enemies: Enemy[],
    private readonly bus: EventBus
  ) {
    this.cases = corridor.supplies.map((item) => ({ item, bounds: crateBounds(item.data) }))
    this.reset()
  }

  reset() {
    for (const { item, bounds } of this.cases) {
      this.corridor.setSupply(item, true)
      setObstacle(this.boxes, bounds, true)
    }
    for (const drop of this.drops) drop.root.visible = false
    for (const piece of this.debris) piece.mesh.visible = false
  }

  private spawn(at: T.Vector3, kind: PickupKind) {
    let drop = this.drops.find((d) => !d.root.visible && d.kind === kind)
    if (!drop) {
      drop = pickup(this.scene, kind)
      this.drops.push(drop)
    }
    drop.age = 0
    drop.root.position.set(at.x, 0, at.z)
    // Settle once in world space, with a small variation in the way each item lands.
    drop.root.rotation.y = 0.36 * Math.sin(at.x * 7 + at.z * 2)
    drop.root.visible = true
  }

  private shatter(at: T.Vector3) {
    this.bus.emit('shatter')
    for (let i = 0; i < 14; i++) {
      let piece = this.debris.find((d) => !d.mesh.visible)
      if (!piece) {
        piece = fragment(this.scene, i)
        this.debris.push(piece)
      }
      const angle = i * 2.4
      piece.mesh.visible = true
      piece.life = 0.58 + Math.random() * 0.26
      piece.velocity.set(1.64 * Math.cos(angle), 1.3 + Math.random() * 2.3, 1.64 * Math.sin(angle))
      piece.mesh.position.copy(at).addScaledVector(piece.velocity, 0.11)
      piece.mesh.rotation.set(angle, 0, angle)
    }
  }

  private inReach(at: T.Vector3) {
    const offset = this.delta.subVectors(at, this.foot)
    const distance = offset.dot(this.forward)
    const side = offset.x * this.forward.z - offset.z * this.forward.x
    return distance >= -0.14 && distance <= 1.58 && Math.abs(side) < 0.68
  }

  private besideBody(enemy: Enemy) {
    // Prefer a clear patch beside the body so folded limbs don't cover the item.
    const origin = enemy.position.clone()
    origin.y = 0.3
    const offset = this.delta.set(0.57, 0, 0).applyQuaternion(enemy.mesh.root.quaternion)
    for (const side of [1, -1]) {
      const candidate = origin.clone().addScaledVector(offset, side)
      if (clearance(origin, candidate, this.boxes, 0.24) >= origin.distanceTo(candidate)) return candidate
    }
    return origin
  }

  /** Consume the case before spawning debris or loot, even if multiple rays hit it. */
  breakCase(target: T.Object3D) {
    const supply = this.cases.find(({ item }) => item.target === target)
    if (!supply?.item.root.visible) return false
    const { item, bounds } = supply
    this.corridor.setSupply(item, false)
    setObstacle(this.boxes, bounds, false)
    this.shatter(item.root.position)
    this.spawn(item.root.position, item.data.drop)
    return true
  }

  private stomp() {
    for (const { item } of this.cases) {
      if (this.inReach(item.root.position)) this.breakCase(item.target)
    }
    for (const enemy of this.enemies) {
      const p = enemy.position
      if (!this.inReach(p) || clearance(this.foot, p, this.boxes) < this.foot.distanceTo(p) - 0.01) continue
      const kind = enemy.stomp()
      if (kind) this.spawn(this.besideBody(enemy), kind)
    }
  }

  update(dt: number, player: Player, actions: Actions) {
    this.foot.copy(player.position).y += 0.14
    if (actions.stomp) {
      this.forward.set(-Math.sin(player.yaw), 0, -Math.cos(player.yaw))
      this.stomp()
    }
    for (const d of this.debris) {
      if (!d.mesh.visible) continue
      d.velocity.y -= 12 * dt
      d.mesh.position.addScaledVector(d.velocity, dt)
      d.mesh.rotation.x += 11 * dt
      d.mesh.rotation.z += 7 * dt
      d.life -= dt
      if (d.life <= 0 || d.mesh.position.y < 0) d.mesh.visible = false
    }
    for (const d of this.drops) {
      if (!d.root.visible) continue
      d.age += dt
      const p = d.root.position
      const distance = Math.hypot(p.x - this.foot.x, p.z - this.foot.z)
      if (distance > (actions.collect ? 1.85 : 0.83) || (!actions.collect && d.age < 0.32)) continue
      if (clearance(this.foot, p, this.boxes) < this.foot.distanceTo(p) - 0.01) continue
      if (player.collect(d.kind)) d.root.visible = false
    }
  }
}
