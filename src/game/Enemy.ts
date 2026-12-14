import * as T from 'three'
import type { EventBus } from '../core/EventBus'
import { EnemyMesh, type Part } from '../graphics/meshes/EnemyMesh'
import { clearance, isPerimeter, slide, floorHeight } from '../physics/Collision'
import { exitZ, type Room, type Spawn } from '../world/LevelTypes'
import { gallery } from '../world/RoomTemplates'
import type { Player } from './Player'
import { stasisDuration, stasisScale } from './Stasis'

const damageTable = () => ({ head: 2, torso: 9, leftArm: 2, rightArm: 2, leftLeg: 2, rightLeg: 2 })

export class Enemy {
  readonly mesh = new EnemyMesh()
  readonly position = this.mesh.root.position
  readonly severed = new Set<Part>()
  dead = false
  dormant = true
  active = false
  stasisRemaining = 0
  private poseTime = 0
  private looted = false
  private hp = damageTable()
  private stride = 0
  private exposure = 0
  private alert = 0
  private pace = 0
  private side = 1
  private cooldown = 0
  private strike = 0
  private crawl = 0
  private collapse = 0
  private stagger = 0
  private readonly delta = new T.Vector3()

  constructor(private readonly spawn: Spawn, private readonly bus: EventBus, private readonly room: Room) {
    this.reset()
  }

  get roomId() {
    return this.room.id
  }

  reset() {
    this.mesh.reset()
    this.position.set(this.spawn.at[0], 0, this.spawn.at[1])
    this.position.y = floorHeight(this.position.x, this.position.z, this.room.surfaces)
    this.mesh.root.rotation.y = 0
    this.hp = damageTable()
    this.side = 1
    this.alert = this.pace = this.exposure = 0
    this.active = this.dead = false
    this.looted = false
    this.poseTime = this.stasisRemaining = 0
    this.severed.clear()
    this.stride = this.crawl = this.strike = this.stagger = this.cooldown = this.collapse = 0
    this.mesh.pose(0, 0, 0, 0, 0, 0, 0)
  }

  private wake() {
    if (this.active) return
    this.active = true
    this.bus.emit('screech')
  }

  freeze() {
    if (this.dead) return
    this.wake()
    this.stasisRemaining = stasisDuration
    this.mesh.stasis(this.stasisRemaining)
    this.bus.emit('stasisHit')
  }

  private die() {
    this.dead = true
    this.bus.emit('eliminated')
    this.stasisRemaining = 0
    this.mesh.stasis(0)
    this.bus.emit('screech')
  }

  stomp() {
    if (this.looted || (!this.dead && this.crawl < 0.65)) return
    if (!this.dead) this.die()
    this.looted = true
    return this.spawn.drop
  }

  hit(part: Part, damage: number) {
    if (this.dead || this.severed.has(part)) return false
    this.wake()
    this.hp[part] -= part === 'torso' ? damage * 0.65 : damage
    this.stagger = 0.67
    if (this.hp[part] > 0) return false
    if (part !== 'torso') {
      this.severed.add(part)
      this.stagger = 1
      this.strike = 0
      this.bus.emit('sever')
    }
    if (this.severed.size >= 2 || this.hp.torso <= 0) this.die()
    return part !== 'torso'
  }

  update(elapsed: number, player: Player, boxes: readonly T.Box3[], others: Enemy[]) {
    // Only the portion of this frame inside the five-second window runs in slow motion.
    if (this.dormant) return
    const slowed = Math.min(elapsed, this.stasisRemaining)
    const dt = slowed * stasisScale + (elapsed - slowed)
    if (slowed > 0) {
      this.stasisRemaining -= slowed
      this.mesh.stasis(this.stasisRemaining)
    }
    this.poseTime += dt
    const d = this.delta.subVectors(player.position, this.position)
    const distance = d.length()
    let moving = false
    const legLost = this.severed.has('leftLeg') || this.severed.has('rightLeg')
    this.crawl = T.MathUtils.damp(this.crawl, legLost ? 1 : 0, 9, dt)
    this.stagger = Math.max(0, this.stagger - dt * 3.7)
    if (this.dead) {
      this.collapse = Math.min(1, this.collapse + dt * 1.86)
      this.strike = 0
    } else {
      if (!this.active) {
        this.exposure = player.light.illuminates(this.position, boxes)
          ? this.exposure + dt
          : Math.max(0, this.exposure - dt * 2)
        if (distance < this.spawn.wakeDistance || this.exposure >= 0.32) this.wake()
      }
      if (this.active) {
        this.mesh.root.rotation.y = Math.atan2(d.x, d.z)
        this.cooldown -= dt
        const range = legLost ? 1.57 : 1.31
        const close = distance < range && clearance(this.position, player.position, boxes) >= distance - 0.01
        if (this.strike > 0) {
          const prev = this.strike
          this.strike = Math.max(0, this.strike - dt)
          if (prev > 0.22 && this.strike <= 0.22 && close) player.damage(25)
        } else if (close && this.cooldown <= 0) {
          this.side = this.severed.has('leftArm') ? -1 : this.severed.has('rightArm') ? 1 : -this.side
          this.strike = 0.63
          this.cooldown = 1.49
          this.bus.emit('screech')
        } else if (!close || distance > range - 0.21) {
          moving = true
          // Head for the alcove mouth first when a side wall hides the target.
          const { sideRoom: alcove, width, entryZ, bayLength } = this.room
          if (alcove) {
            const edge = width / 2 - 0.56
            const inside = (x: number) => x * alcove.side > edge - 0.4
            if (
              inside(this.position.x) !== inside(player.position.x) &&
              clearance(this.position, player.position, boxes) < distance - 0.01
            ) {
              d.set(
                alcove.side * (edge - 0.68) - this.position.x,
                0,
                entryZ - (alcove.bay + 0.5) * bayLength - this.position.z
              )
            }
          }
          // Approach the ramp mouth before turning toward someone on the opposite deck.
          if (this.room.kind === 'cargo_bay') {
            const here = entryZ - this.position.z,
              goal = entryZ - player.position.z
            const offAxis = Math.abs(this.position.x) > gallery.ramp - 0.48
            if (here >= gallery.end && goal < gallery.end && offAxis)
              d.set(-this.position.x, 0, entryZ - gallery.end - 0.82 - this.position.z)
            else if (here <= gallery.lip && goal > gallery.lip && offAxis)
              d.set(-this.position.x, 0, entryZ - gallery.lip + 0.9 - this.position.z)
            else if (here >= gallery.top && goal < gallery.top && offAxis)
              d.set(-this.position.x, 0, entryZ - gallery.top - 0.9 - this.position.z)
            else if ((here > gallery.lip && here < gallery.end) || here < gallery.top)
              d.x = T.MathUtils.clamp(player.position.x, -1.25, 1.25) - this.position.x
          }
          d.y = 0
          d.normalize()
          // Deflect around the near corners of cargo when it blocks a pursuit.
          for (let i = 0; i < boxes.length; i++) {
            if (isPerimeter(boxes[i]!)) continue
            const { min, max } = boxes[i]!
            const p = this.position,
              r = 0.38
            if (
              p.x > min.x - r &&
              p.x < max.x + r &&
              ((p.z <= min.z && p.z > min.z - r && d.z > 0) || (p.z >= max.z && p.z < max.z + r && d.z < 0))
            ) {
              d.x = min.x + max.x < 0 ? 1 : -1
            }
            if (
              p.z > min.z - r &&
              p.z < max.z + r &&
              ((p.x <= min.x && p.x > min.x - r && d.x > 0) || (p.x >= max.x && p.x < max.x + r && d.x < 0))
            ) {
              d.z = player.position.z > p.z ? 1 : -1
            }
          }
          const speed = this.spawn.speed * (1 - this.crawl * 0.63) * (1 - this.stagger * 0.83)
          d.setLength(speed * dt)
          for (const other of others) {
            if (other === this || other.dead || other.dormant) continue
            const sep = this.position.distanceTo(other.position)
            if (sep < 0.88)
              d.addScaledVector(
                new T.Vector3().subVectors(this.position, other.position),
                (0.88 - sep) * dt * 4
              )
          }
          slide(this.position, d, 0.32, boxes)
          // A waiting enemy can attack through the open hatch, but must stay on its own side of the seal.
          this.position.z = T.MathUtils.clamp(
            this.position.z,
            exitZ(this.room) + 0.49,
            this.room.entryZ - 0.49
          )
          this.stride += dt * (legLost ? 4 : 7.3)
        }
      }
    }
    this.position.y = floorHeight(this.position.x, this.position.z, this.room.surfaces)
    this.pace = T.MathUtils.damp(this.pace, moving ? 1 : 0, 13, dt)
    this.alert = T.MathUtils.damp(this.alert, this.active ? 1 : 0, 7, dt)
    // Lift, sweep through the damage frame, then recover.
    const windup = T.MathUtils.smoothstep(this.strike, 0.42, 0.63)
    const contact = T.MathUtils.smoothstep(this.strike, 0.01, 0.22)
    const strike = contact * (1 - 1.73 * T.MathUtils.smoothstep(this.strike, 0.22, 0.42) + 0.73 * windup)
    this.mesh.pose(
      this.poseTime + this.spawn.at[0],
      this.stride,
      this.pace,
      this.crawl,
      strike,
      this.collapse,
      this.stagger,
      this.alert,
      this.side
    )
    this.mesh.root.updateMatrixWorld(true)
  }
}
