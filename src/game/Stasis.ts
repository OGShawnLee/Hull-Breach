import * as T from 'three'
import { cyan, glow, group, light, part, rock } from '../graphics/Materials'

export const stasisDuration = 5
export const stasisScale = 0.25

/** A partial cell recharges in place. Only full cells can be spent. */
export class Stasis {
  readonly capacity = 2
  energy = this.capacity
  private cooldown = 0

  reset() {
    this.energy = this.capacity
    this.cooldown = 0
  }

  refill() {
    if (this.energy >= this.capacity) return false
    this.energy = Math.min(this.capacity, this.energy + 1)
    return true
  }

  update(dt: number, cast: boolean) {
    this.cooldown = Math.max(0, this.cooldown - dt)
    this.energy = Math.min(this.capacity, this.energy + dt / 22)
    if (!cast || this.cooldown > 0 || this.energy < 1) return false
    this.energy--
    this.cooldown = 0.38
    return true
  }
}

/** Visible in flight. Combat sweeps the segment travelled on each simulation step. */
export class StasisBolt {
  readonly root: T.Group
  readonly direction = new T.Vector3()
  readonly speed = 12
  remaining = 0

  constructor(scene: T.Scene) {
    this.root = group(scene)
    this.root.visible = false
    rock(this.root, light(0xceffff), 0, 0, 0, 0.105, 0.105, 0.14)
    const shell = new T.MeshBasicMaterial({
      color: cyan,
      blending: T.AdditiveBlending,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
    rock(this.root, shell, 0, 0, 0, 0.22, 0.22, 0.22)
    part(this.root, new T.ConeGeometry(0.19, 0.9, 8), shell, 0, 0, -0.43).rotation.x = -Math.PI / 2
    glow(this.root, cyan, 0, 0, 0, 1.72, 1.72, 0.98)
  }

  launch(origin: T.Vector3, direction: T.Vector3) {
    this.direction.copy(direction)
    this.root.position.copy(origin)
    this.root.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), direction)
    this.remaining = 32
    this.root.visible = true
  }

  reset() {
    this.remaining = 0
    this.root.visible = false
  }
}
