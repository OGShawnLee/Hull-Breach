import { MathUtils, Vector3 } from 'three'
import type { Room } from '../world/LevelTypes'
import { garden } from '../world/RoomTemplates'

interface View {
  position: Vector3
  yaw: number
  pitch: number
}

/** Approach from the tree side. The armrests and back are solid. */
export function nearbyBench(room: Room, p: Vector3) {
  if (room.kind !== 'arboretum' || Math.abs(p.y - garden.floor) > 0.05) return
  const z = p.z - (room.entryZ - garden.half)
  for (const angle of garden.benches) {
    const depth = garden.seatRadius - p.x * Math.sin(angle) - z * Math.cos(angle)
    const side = p.x * Math.cos(angle) - z * Math.sin(angle)
    if (depth > 0 && depth <= 1.55 && Math.abs(side) <= 1.15) return angle
  }
}

/** A reversible transition. Save the exact collision-free starting point for standing. */
export class Reflection {
  private readonly start = new Vector3()
  private readonly seat = new Vector3()
  private yaw = 0
  private pitch = 0
  private turn = 0
  private progress = 0
  private sitting = false
  prompt = ''

  get active() {
    return this.sitting || this.progress > 0
  }

  get pose() {
    return MathUtils.smoothstep(this.progress, 0.4, 1)
  }

  reset() {
    this.progress = 0
    this.sitting = false
    this.prompt = ''
  }

  update(dt: number, player: View, room: Room, pressed: boolean, available: boolean) {
    this.prompt = ''
    if (!this.active) {
      if (!available) return false
      const angle = nearbyBench(room, player.position)
      if (angle === undefined) return false
      if (!pressed) {
        this.prompt = 'Sit'
        return false
      }
      this.start.copy(player.position)
      this.yaw = player.yaw
      this.pitch = player.pitch
      // The abandoned gear sits to the right of each bench's centre.
      const heading = angle - 0.24 / garden.seatRadius
      const radius = garden.seatRadius - 0.08
      this.seat.set(
        Math.sin(heading) * radius,
        garden.floor,
        room.entryZ - garden.half + Math.cos(heading) * radius
      )
      const delta = heading - this.yaw
      this.turn = Math.atan2(Math.sin(delta), Math.cos(delta))
      this.sitting = true
    } else if (pressed) this.sitting = !this.sitting

    this.progress = MathUtils.clamp(this.progress + dt * (this.sitting ? 1 : -1.25), 0, 1)
    player.position.lerpVectors(this.start, this.seat, MathUtils.smoothstep(this.progress, 0.18, 1))
    player.yaw = this.yaw + this.turn * MathUtils.smoothstep(this.progress, 0, 0.75)
    player.pitch = MathUtils.lerp(this.pitch, 0.46, MathUtils.smoothstep(this.progress, 0, 1))
    if (this.progress === 1) this.prompt = 'Stand'
    return true
  }
}
