import * as T from 'three'
import { PlayerMesh } from '../graphics/meshes/PlayerMesh'
import { clearance, slide, floorHeight } from '../physics/Collision'
import type { Input } from '../core/Input'
import type { EventBus } from '../core/EventBus'
import type { PickupKind, Point, Room, Surface } from '../world/LevelTypes'
import { PlasmaCutter, type Weapon } from './Weapon'
import type { Enemy } from './Enemy'
import { Stasis } from './Stasis'
import { Reflection } from './Reflection'
import { Inventory, itemTypes } from './Inventory'

export interface Actions {
  fire: boolean
  stasis: boolean
  stomp: boolean
  collect: boolean
  drop: boolean
}

/** Shared by the renderer and perception. Distances are metres, angles are half-cones. */
export class SuitLight {
  readonly origin = new T.Vector3()
  readonly direction = new T.Vector3()
  private readonly target = new T.Vector3()
  private readonly delta = new T.Vector3()
  focus = 0
  angle = 0.61
  range = 8

  update(position: T.Vector3, yaw: number, pitch: number, aim: number, bob: number) {
    const focus = (this.focus = T.MathUtils.smoothstep(aim, 0, 1))
    this.angle = T.MathUtils.lerp(0.61, 0.155, focus)
    this.range = T.MathUtils.lerp(8, 26, focus)
    this.origin
      .set(0.32, 1.51 + bob, -0.27)
      .applyAxisAngle(T.Object3D.DEFAULT_UP, yaw)
      .add(position)
    const elevation = pitch - 0.2 * (1 - focus) + 0.012 * focus
    const heading = yaw - 0.035 * focus
    this.direction.set(
      -Math.sin(heading) * Math.cos(elevation),
      Math.sin(elevation),
      -Math.cos(heading) * Math.cos(elevation)
    )
  }

  illuminates(feet: T.Vector3, obstacles: readonly T.Box3[]) {
    if (this.focus < 0.94) return false
    this.target.copy(feet).y += 1.28
    this.delta.subVectors(this.target, this.origin)
    const distance = this.delta.length()
    // Only the bright core wakes a creature. The penumbra can brush past it.
    return (
      distance < this.range &&
      this.delta.dot(this.direction) > distance * Math.cos(this.angle * 0.74) &&
      clearance(this.origin, this.target, obstacles) >= distance - 0.001
    )
  }
}

export class Player {
  readonly mesh = new PlayerMesh()
  readonly light = new SuitLight()
  readonly stasis = new Stasis()
  readonly reflection = new Reflection()
  readonly position = this.mesh.root.position
  readonly weapon: Weapon
  readonly inventory: Inventory
  hp = 100
  yaw = 0
  pitch = -0.041
  aim = 0
  bob = 0
  private stride = 0
  private speed = 0
  private forward = 0
  private strafe = 0
  private turn = 0
  private sprint = 0
  private immunity = 0
  private stompTime = 0
  private inspect = 0
  private readonly move = new T.Vector3()

  constructor(private readonly start: Point, private readonly bus: EventBus) {
    this.inventory = new Inventory(bus)
    this.weapon = new PlasmaCutter(bus, this.inventory)
    this.reset()
  }

  reset() {
    this.position.set(this.start[0], 0, this.start[1])
    this.hp = 100
    this.mesh.health(100)
    this.pitch = -0.041
    this.mesh.root.rotation.y = this.yaw = this.aim = this.bob = this.stride = this.speed = this.immunity = 0
    this.forward = this.strafe = this.sprint = this.turn = 0
    this.inventory.reset()
    this.reflection.reset()
    this.weapon.reset()
    this.inspect = 0
    this.stompTime = 0
    this.stasis.reset()
    this.mesh.stasis(this.stasis.energy)
  }

  collect(kind: PickupKind, count: number) {
    if (!this.inventory.add(itemTypes[kind], count)) return false
    this.weapon.syncAmmo()
    this.bus.emit('collect')
    return true
  }

  private useItem() {
    const selected = this.inventory.selected
    if (!selected) return
    if (selected.type === 'plasma_ammo') {
      this.weapon.requestReload()
      return
    }
    if (selected.type === 'med_pack') {
      if (this.hp <= 0 || this.hp >= 100) return this.bus.emit('dry')
      this.hp = Math.min(100, this.hp + 35)
      this.mesh.health(this.hp)
    } else {
      if (!this.stasis.refill()) return this.bus.emit('dry')
      this.mesh.stasis(this.stasis.energy)
    }
    this.inventory.takeSelected()
    this.bus.emit('useItem')
  }

  damage(amount: number) {
    if (this.immunity > 0) return
    this.hp = Math.max(0, this.hp - amount)
    this.mesh.health(this.hp)
    this.immunity = 0.82
    this.bus.emit('hurt')
  }

  update(
    dt: number,
    t: number,
    input: Input,
    boxes: readonly T.Box3[],
    enemies: Enemy[],
    surfaces: readonly Surface[],
    room: Room
  ): Actions {
    this.immunity -= dt
    const inv = this.inventory
    const toggled = !this.reflection.active && input.pressed('Tab', 'KeyI')
    if (toggled) inv.toggle()
    const available = !inv.open && !toggled && !input.down('Mouse2') && !this.stompTime && !this.weapon.reload
    const reflecting = this.reflection.update(dt, this, room, input.collect, available)
    const browsing = reflecting || inv.open || toggled
    if (browsing) {
      this.stompTime = 0
      this.aim = 0
      if (inv.open) {
        inv.move(
          Number(input.pressed('KeyD', 'ArrowRight')) - Number(input.pressed('KeyA', 'ArrowLeft')),
          Number(input.pressed('KeyS', 'ArrowDown')) - Number(input.pressed('KeyW', 'ArrowUp'))
        )
        if (input.pressed('Enter', 'Space')) this.useItem()
      }
    }
    const aiming = !browsing && input.down('Mouse2')
    const cast = this.stasis.update(dt, aiming && input.castStasis)
    this.mesh.stasis(this.stasis.energy)
    if (!browsing && input.stomp && this.stompTime <= 0) this.stompTime = 0.76
    // Strike once as the boot lands, even if a long frame skips over contact.
    const previous = this.stompTime
    this.stompTime = Math.max(0, previous - dt)
    const stomp = previous > 0.46 && this.stompTime <= 0.46
    if (stomp) this.bus.emit('stomp')
    const phase = Math.min(1, (0.76 - this.stompTime) / 0.6)
    this.aim = T.MathUtils.damp(this.aim, aiming ? 1 : 0, 14, dt)
    const sensitivity = 0.00225 - this.aim * 0.00095
    if (!browsing) {
      this.yaw -= input.dx * sensitivity
      this.pitch = T.MathUtils.clamp(this.pitch - input.dy * sensitivity, -0.99, 0.87)
    }
    this.mesh.root.rotation.y = this.yaw
    const sprint = !browsing && !aiming && input.down('ShiftLeft', 'ShiftRight')
    const x = browsing ? 0 : Number(input.down('KeyD')) - Number(input.down('KeyA'))
    const z = browsing ? 0 : Number(input.down('KeyS')) - Number(input.down('KeyW'))
    const d = this.move.set(x, 0, z).applyQuaternion(this.mesh.root.quaternion)
    d.setLength(dt * (sprint ? 5.15 : aiming ? 1.65 : 2.92) * T.MathUtils.smoothstep(phase, 0.55, 1))
    for (const enemy of enemies) {
      if (enemy.dead || enemy.dormant) continue
      const separation = this.position.distanceTo(enemy.position)
      if (separation < 0.79) {
        const normal = new T.Vector3().subVectors(this.position, enemy.position).normalize()
        d.addScaledVector(normal, Math.max(0, -d.dot(normal)))
      }
    }
    const px = this.position.x,
      pz = this.position.z
    slide(this.position, d, 0.37, boxes)
    this.position.y = floorHeight(this.position.x, this.position.z, surfaces)
    const dist = Math.hypot(this.position.x - px, this.position.z - pz)
    const before = this.stride
    this.stride += dist * (sprint ? 2.6 : 3.25)
    if (Math.floor(this.stride / Math.PI) !== Math.floor(before / Math.PI)) this.bus.emit('step')
    this.speed = T.MathUtils.damp(this.speed, dist > 0 ? (sprint ? 1 : 0.65) : 0, 13, dt)
    this.bob = 0.021 * this.speed * Math.cos(this.stride * 2)
    this.light.update(this.position, this.yaw, this.pitch, this.aim, this.bob)
    const sit = this.reflection.pose
    this.light.origin.y -= 0.31 * sit
    const shot = this.weapon.update(dt, browsing ? null : input)
    const norm = Math.hypot(x, z) || 1
    this.forward = T.MathUtils.damp(this.forward, -z / norm, 16, dt)
    this.strafe = T.MathUtils.damp(this.strafe, x / norm, 16, dt)
    this.turn = T.MathUtils.damp(
      this.turn,
      browsing ? 0 : T.MathUtils.clamp((-input.dx * sensitivity) / (dt * 3 + 0.001), -1, 1),
      10,
      dt
    )
    this.sprint = T.MathUtils.damp(this.sprint, sprint && dist > 0 ? 1 : 0, 10, dt)
    this.inspect = shot || cast ? 0 : T.MathUtils.damp(this.inspect, inv.open ? 1 : 0, 19, dt)
    const posePitch = T.MathUtils.lerp(this.pitch, -0.45, this.inspect)
    this.mesh.pose({
      time: t,
      sit,
      stomp: phase,
      stride: this.stride,
      speed: this.speed,
      aim: this.aim,
      pitch: posePitch,
      inspect: this.inspect,
      recoil: this.weapon.recoil,
      reload: this.weapon.reload,
      turn: this.turn,
      forward: this.forward,
      strafe: this.strafe,
      sprint: this.sprint,
      hurt: Math.max(0, (this.immunity - 0.5) / 0.32) ** 2,
    })
    this.weapon.pose(this.mesh.grip, this.yaw, posePitch - 0.85 * sit, this.aim, Math.max(this.inspect, sit))
    return {
      fire: shot,
      stasis: cast,
      stomp,
      collect: !browsing && input.collect,
      drop: inv.open && input.pressed('KeyX'),
    }
  }
}
