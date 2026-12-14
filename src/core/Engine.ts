import { SceneManager } from '../graphics/SceneManager'
import { InventoryHolo } from '../graphics/meshes/InventoryHolo'
import { GameState, type Phase } from '../game/GameState'
import { Player, type Actions } from '../game/Player'
import { Overlay } from '../ui/Overlay'
import { WorldStream } from '../world/WorldStream'
import type { Ship } from '../world/LevelTypes'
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
  private readonly world: WorldStream
  private previous = 0
  private clock = 0

  constructor(host: HTMLElement, level: Ship) {
    const g = (this.graphics = new SceneManager(host, this.bus))
    this.player = new Player([0, 0], this.bus)
    g.addSuit(this.player.mesh.root)
    this.holo = new InventoryHolo(this.player.mesh.mounts.projector, level)
    this.bus.on('inventoryReset', () => this.holo.reset())
    g.scene.add(this.player.weapon.root)
    this.world = new WorldStream(g.scene, g.camera, this.bus, level)
    this.bus.on('eliminated', () => this.state.enemiesEliminated++)
    this.world.reset(1, true)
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
    g.renderer.setAnimationLoop((ms) => this.frame(ms))
  }

  private play() {
    if (this.state.phase === 'playing') return
    if (this.state.phase !== 'paused') {
      const debug = this.state.phase === 'title' ? new URLSearchParams(location.search).get('seed') : null
      const seed =
        debug && /^\d+$/.test(debug) ? Number(debug) >>> 0 : crypto.getRandomValues(new Uint32Array(1))[0]!
      this.state.reset(seed)
      this.audio.reset()
      this.graphics.reset()
      this.world.combat.reset()
      this.world.pickups.reset()
      this.player.reset()
      this.player.weapon.root.visible = true
      this.world.reset(seed)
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
    this.overlay.show(phase, this.state)
  }

  private frame(ms: number) {
    const dt = Math.min(0.05, Math.max(0, (ms - this.previous) / 1000))
    this.previous = ms
    const { graphics: g, player: p, state: s, input } = this
    const { boxes, enemies, pickups, combat, surfaces } = this.world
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
      actions = p.update(dt, s.elapsed, input, boxes, enemies, surfaces, this.world.active.level)
      this.overlay.benchPrompt(p.reflection.prompt)
      if (actions.fire) g.muzzleFlash(p.weapon.trajectory().origin)
      for (const e of enemies) e.update(dt, p, boxes, enemies)
    }
    // Firing during a closing fold must use the gameplay camera for the centre ray.
    const projection = this.holo.advance(dt, p.inventory.open, !!(actions?.fire || actions?.stasis))
    g.view(
      p.position,
      p.yaw,
      p.pitch,
      p.aim,
      p.bob,
      boxes,
      title,
      this.clock,
      dt,
      p.light,
      this.overlay.pointer,
      projection,
      p.reflection.pose
    )
    if (actions) {
      for (const enemy of enemies) {
        enemy.mesh.root.visible = !enemy.dormant && Math.abs(enemy.position.z - g.camera.position.z) < 32
      }
      this.world.interact(dt, p, actions)
      pickups.update(dt, p, actions)
      combat.update(dt, p, actions)
      const slot = this.holo.update(g.camera, projection, p.inventory, p.hp, p.stasis.energy, this.clock)
      p.mesh.trackSlot(slot, projection, dt)
      if (p.hp <= 0) this.stop('dead')
      else this.world.resolve(dt, p, actions, s)
      this.audio.update(dt, g.camera, this.world, p)
    }
    input.endFrame()
    this.overlay.hurt(s.damageFlash * 0.81)
    g.draw(this.clock, dt, this.world)
  }
}
