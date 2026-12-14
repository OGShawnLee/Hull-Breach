import * as T from 'three'
import { CutterMesh } from '../graphics/meshes/CutterMesh'
import type { EventBus } from '../core/EventBus'
import type { Input } from '../core/Input'
import type { Inventory } from './Inventory'

export interface Shot {
  origin: T.Vector3
  axis: T.Vector3
  spacing: number
  damage: number
  speed: number
}

export interface Weapon {
  readonly root: T.Group
  readonly recoil: number
  readonly reload: number
  update(dt: number, input: Input | null): boolean
  pose(grip: T.Object3D, yaw: number, pitch: number, aim: number, inspect: number): void
  trajectory(): Shot
  requestReload(): boolean
  syncAmmo(): void
  reset(): void
}

export class PlasmaCutter implements Weapon {
  private readonly mesh = new CutterMesh()
  readonly root = this.mesh.root
  private readonly capacity = 10
  private rounds = this.capacity
  private cooldown = 0
  private loading = 0
  private vertical = false
  private turn = 0
  recoil = 0

  get reload() {
    return this.loading > 0 ? 1 - this.loading / 1.34 : 0
  }

  constructor(private readonly bus: EventBus, private readonly inventory: Inventory) {}

  syncAmmo() {
    this.mesh.ammo(this.rounds, this.inventory.ammo, this.loading > 0)
  }

  requestReload() {
    if (this.loading > 0) return false
    if (!this.inventory.ammo || this.rounds === this.capacity) {
      this.bus.emit('dry')
      return false
    }
    this.loading = 1.34
    this.bus.emit('reload')
    return true
  }

  reset() {
    this.rounds = this.capacity
    this.loading = this.cooldown = this.turn = this.recoil = 0
    this.vertical = false
    this.mesh.barrel.rotation.z = 0
    this.mesh.screen.color.setScalar(1)
    this.syncAmmo()
  }

  update(dt: number, input: Input | null) {
    this.cooldown -= dt
    this.recoil = Math.max(0, this.recoil - 5.2 * dt)
    if (input?.pressed('KeyQ', 'Space')) {
      this.vertical = !this.vertical
      this.bus.emit('click')
    }
    this.turn = T.MathUtils.clamp(this.turn + (this.vertical ? 1 : -1) * dt * 5.2, 0, 1)
    this.mesh.barrel.rotation.z = T.MathUtils.smoothstep(this.turn, 0, 1) * Math.PI * 0.5
    if (this.loading > 0) {
      this.loading = Math.max(0, this.loading - dt)
      if (this.loading === 0) {
        const transfer = this.inventory.takeAmmo(this.capacity - this.rounds)
        this.rounds += transfer
        this.bus.emit(transfer ? 'click' : 'dry')
      }
    } else if (
      input &&
      (input.pressed('KeyR') ||
        (this.rounds === 0 &&
          (input.pressed('Mouse0') ||
            (this.cooldown <= 0 && this.inventory.ammo > 0 && input.down('Mouse0')))))
    ) {
      this.requestReload()
    }
    const fire =
      input !== null &&
      this.loading === 0 &&
      this.cooldown <= 0 &&
      this.rounds > 0 &&
      (input.down('Mouse0') || input.pressed('Mouse0'))
    if (fire) {
      this.rounds--
      this.recoil = 1
      this.cooldown = 0.28
      this.bus.emit('shot')
    }
    this.syncAmmo()
    return fire
  }

  pose(grip: T.Object3D, yaw: number, pitch: number, aim: number, inspect: number) {
    grip.getWorldPosition(this.root.position)
    const arc = Math.sin(this.reload * Math.PI)
    this.root.position.y += 0.144 * (1 - inspect) - 0.042 * arc
    this.root.rotation.set(
      pitch - 0.15 * (1 - aim) + 0.079 * this.recoil,
      yaw + 0.35 * arc - 0.28 * inspect,
      0.89 * arc + 0.18 * inspect,
      'YXZ'
    )
    // Pivot the lowered cutter at the grip and fade its display below the projection.
    this.root.translateY(0.144 * inspect)
    this.root.translateZ(0.089 * this.recoil - 0.051 * inspect)
    this.mesh.screen.color.setScalar(1 - 0.99 * inspect)
    this.root.updateMatrixWorld(true)
  }

  trajectory(): Shot {
    return {
      origin: this.mesh.muzzle.getWorldPosition(new T.Vector3()),
      axis: new T.Vector3(1, 0, 0).applyQuaternion(this.mesh.barrel.getWorldQuaternion(new T.Quaternion())),
      spacing: 0.183,
      damage: 1,
      speed: 75,
    }
  }
}
