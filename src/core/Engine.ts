import { SceneManager } from '../graphics/SceneManager'
import { InventoryHolo } from '../graphics/meshes/InventoryHolo'
import { Combat } from '../game/Combat'
import { Enemy } from '../game/Enemy'
import { GameState, type Phase } from '../game/GameState'
import { Player, type Actions } from '../game/Player'
import { Pickups } from '../game/Pickups'
import { levelBounds } from '../physics/Collision'
import { Overlay } from '../ui/Overlay'
import { exitZ, type Level } from '../world/LevelTypes'
import { ShipAudio } from './Audio'
import { EventBus } from './EventBus'
import { Input } from './Input'

export class Engine {
  private readonly state = new GameState()
  private readonly bus = new EventBus()
  private readonly audio = new ShipAudio(this.bus)
  private readonly graphics: SceneManager
  private readonly input: Input
  private readonly overlay: Overlay
  private readonly player: Player
  private readonly holo: InventoryHolo
  private readonly enemies: Enemy[]
  private readonly combat: Combat
  private readonly pickups: Pickups
  private readonly boxes
  private previous = 0
  private clock = 0
  private unlockedAt = 0

  constructor(host: HTMLElement, private readonly level: Level) {
    const g = (this.graphics = new SceneManager(host, level, this.bus))
    this.boxes = levelBounds(level)
    this.player = new Player(level.start, this.bus)
    g.addSuit(this.player.mesh.root)
    this.holo = new InventoryHolo(this.player.mesh.mounts.projector, level)
    this.bus.on('inventoryReset', () => this.holo.reset())
    this.enemies = level.enemies.map((spawn) => new Enemy(spawn, this.bus))
    g.scene.add(this.player.weapon.root, ...this.enemies.map((e) => e.mesh.root))
    this.pickups = new Pickups(g.scene, g.corridor, this.boxes, this.enemies, this.bus)
    this.combat = new Combat(g.scene, g.camera, g.corridor.targets, this.enemies, this.pickups, this.bus)
    this.input = new Input(
      g.renderer.domElement,
      () => this.stop('paused'),
      () => {
        if (!this.player.inventory.open) return false
        this.player.inventory.close()
        return true
      }
    )
    this.overlay = new Overlay(
      host,
      level,
      () => this.play(),
      (enabled) => this.audio.volume(enabled)
    )
    this.bus.on('hurt', () => (this.state.damageFlash = 1))
    this.overlay.show('title')
    this.player.weapon.root.visible = false
    this.enemies.forEach((e) => (e.mesh.root.visible = false))
    g.renderer.setAnimationLoop((ms) => this.frame(ms))
  }

  private play() {
    if (this.state.phase === 'playing') return
    if (this.state.phase !== 'paused') {
      this.state.reset()
      this.unlockedAt = 0
      this.audio.reset()
      this.graphics.reset()
      this.combat.reset()
      this.pickups.reset()
      this.player.reset()
      this.player.weapon.root.visible = true
      this.enemies.forEach((e) => {
        e.mesh.root.visible = true
        e.reset()
      })
    }
    this.state.phase = 'playing'
    this.overlay.show('playing')
    this.input.start()
    this.audio.start()
  }

  private stop(phase: Exclude<Phase, 'title' | 'playing'>) {
    if (this.state.phase !== 'playing') return
    this.state.phase = phase
    this.input.stop()
    this.audio.pause()
    this.overlay.show(phase)
  }

  private frame(ms: number) {
    const dt = Math.min(0.05, Math.max(0, (ms - this.previous) / 1000))
    this.previous = ms
    const { graphics: g, player: p, state: s, input } = this
    const title = s.phase === 'title'
    const active = s.phase === 'playing'
    if (!active) this.overlay.update(dt)
    if (!title && !active) return
    this.clock += dt
    let actions: Actions | undefined
    if (title) p.mesh.idle(this.clock)
    else {
      g.pace(dt, p.inventory.open)
      s.elapsed += dt
      s.damageFlash = Math.max(0, s.damageFlash - dt * 2.7)
      actions = p.update(dt, s.elapsed, input, this.boxes, this.enemies)
      if (actions.fire) g.muzzleFlash(p.weapon.trajectory().origin)
      for (const e of this.enemies) e.update(dt, p, this.boxes, this.enemies)
    }
    // Firing during a closing fold must use the gameplay camera for the centre ray.
    const projection = this.holo.advance(dt, p.inventory.open, !!(actions?.fire || actions?.stasis))
    g.view(
      p.position,
      p.yaw,
      p.pitch,
      p.aim,
      p.bob,
      this.boxes,
      title,
      this.clock,
      dt,
      p.light,
      this.overlay.pointer,
      projection
    )
    if (actions) {
      for (const enemy of this.enemies) {
        enemy.mesh.root.visible = Math.abs(enemy.position.z - g.camera.position.z) < 32
      }
      this.pickups.update(dt, p, actions)
      this.combat.update(dt, p, actions)
      const slot = this.holo.update(g.camera, projection, p.inventory, p.hp, p.stasis.energy, this.clock)
      p.mesh.trackSlot(slot, projection, dt)
      if (!s.unlocked && this.enemies.every((e) => e.dead)) {
        s.unlocked = true
        this.unlockedAt = s.elapsed
        this.bus.emit('unlock')
      }
      if (p.hp <= 0) this.stop('dead')
      else if (
        s.unlocked &&
        s.elapsed - this.unlockedAt > 1.1 &&
        p.position.z < exitZ(this.level) + 1.52 &&
        Math.abs(p.position.x) < 1.76
      )
        this.stop('won')
    }
    input.endFrame()
    this.overlay.hurt(s.damageFlash * 0.81)
    g.draw(this.clock, dt, s.unlocked)
  }
}
