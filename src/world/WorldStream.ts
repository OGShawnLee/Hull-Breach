import type { Box3, Scene, Camera } from 'three'
import type { EventBus } from '../core/EventBus'
import { Combat } from '../game/Combat'
import { Enemy } from '../game/Enemy'
import type { GameState } from '../game/GameState'
import { Pickups } from '../game/Pickups'
import type { Player, Actions } from '../game/Player'
import { disposeTree } from '../graphics/Materials'
import { CorridorKit } from '../graphics/meshes/CorridorKit'
import { roomBounds, setObstacle } from '../physics/Collision'
import { exitZ, socket, type Ship, type Room } from './LevelTypes'
import { ShipGenerator } from './ShipGenerator'

interface LoadedRoom {
  level: Room
  kit: CorridorKit
  collision: ReturnType<typeof roomBounds>
  enemies: Enemy[]
}

/** All scene and registry membership for a sector changes here, after combat. */
export class WorldStream {
  readonly boxes: Box3[] = []
  readonly enemies: Enemy[] = []
  readonly pickups: Pickups
  readonly combat: Combat
  active!: LoadedRoom
  next!: LoadedRoom
  locked = false
  private generator!: ShipGenerator
  private opening = false
  private progress = 0

  constructor(
    private readonly scene: Scene,
    camera: Camera,
    private readonly bus: EventBus,
    private readonly ship: Ship
  ) {
    this.pickups = new Pickups(scene, this.boxes, this.enemies, bus)
    this.combat = new Combat(scene, camera, this.pickups, bus)
  }

  reset(seed: number, preview = false) {
    if (this.active) {
      this.unload(this.active)
      this.unload(this.next)
    }
    this.generator = new ShipGenerator(seed, this.ship)
    this.active = this.load()
    this.next = this.load()
    this.enter(preview)
  }

  private load(): LoadedRoom {
    const level = this.generator.next()
    const kit = new CorridorKit(level)
    const collision = roomBounds(level)
    this.boxes.push(...collision.bounds)
    this.pickups.attach(kit)
    kit.root.visible = false
    this.scene.add(kit.root)
    const enemies = level.enemies.map((spawn) => new Enemy(spawn, this.bus, level))
    for (const enemy of enemies) {
      this.combat.register(enemy)
      enemy.mesh.root.visible = false
      this.scene.add(enemy.mesh.root)
      this.enemies.push(enemy)
    }
    return { level, kit, collision, enemies }
  }

  private unload({ kit, collision, enemies }: LoadedRoom) {
    this.pickups.detach(kit)
    this.combat.unregisterSurfaces(kit.targets)
    kit.targets.length = 0
    for (const enemy of enemies) {
      this.combat.unregister(enemy)
      this.enemies.splice(this.enemies.indexOf(enemy), 1)
      disposeTree(enemy.mesh.root)
    }
    for (const box of collision.bounds) setObstacle(this.boxes, box, false)
    setObstacle(this.boxes, collision.back, false)
    disposeTree(kit.root)
  }

  private reveal(room: LoadedRoom) {
    room.kit.prepare(true)
    room.kit.root.visible = true
    this.combat.registerSurfaces(room.kit.targets)
  }

  private enter(preview = false) {
    const { kit, collision, enemies, level } = this.active
    this.opening = false
    this.progress = 0
    this.reveal(this.active)
    kit.seal()
    this.boxes.push(collision.back)
    this.pickups.activate(level.id, exitZ(level))
    for (const enemy of enemies) enemy.dormant = preview
    this.locked = level.scenario === 'quarantine' && enemies.some((e) => !e.dead)
    if (this.locked) this.bus.emit('quarantine')
    if (level.scenario === 'hull_stress') this.bus.emit('stress')
  }

  resolve(dt: number, player: Player, actions: Actions, state: GameState) {
    this.next.kit.prepare()
    const { level, kit, collision, enemies } = this.active
    if (this.locked && enemies.every((e) => e.dead)) {
      this.locked = false
      this.bus.emit('unlock')
    }
    const dz = player.position.z - exitZ(level)
    if (
      !this.locked &&
      !this.opening &&
      Math.abs(player.position.x) < socket.halfWidth + 0.3 &&
      dz < (actions.collect ? 4.4 : 2.2)
    ) {
      this.opening = true
      this.reveal(this.next)
      for (const e of this.next.enemies) e.dormant = false
      this.bus.emit('bulkhead')
    }
    if (this.opening && this.progress < 1) {
      this.progress = Math.min(1, this.progress + dt * 1.55)
      collision.slideDoor(this.progress)
    }
    kit.door.set(this.progress, this.locked, state.elapsed)
    // Wait for the 2.15 m camera boom and its near plane to clear the seal.
    if (this.progress < 1 || dz > -2.55) return

    this.unload(this.active)
    this.active = this.next
    state.sectorsCleared++
    player.inventory.sector = this.active.level.id
    player.inventory.revision++
    this.bus.emit('seal')
    this.enter()
    this.next = this.load()
  }
}
