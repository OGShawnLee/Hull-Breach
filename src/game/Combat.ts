import * as T from 'three'
import type { EventBus } from '../core/EventBus'
import { box, cyan, glow, group, light, rock } from '../graphics/Materials'
import type { Part } from '../graphics/meshes/EnemyMesh'
import type { Enemy } from './Enemy'
import type { Pickups } from './Pickups'
import type { Shot } from './Weapon'
import type { Actions, Player } from './Player'
import { floorHeight } from '../physics/Collision'
import type { Surface } from '../world/LevelTypes'
import type { Interactables } from '../world/Interactables'
import { StasisBolt } from './Stasis'

interface Debris {
  obj: T.Object3D
  velocity: T.Vector3
  tumble: T.Vector3
  ttl: number
  limb: boolean
}

interface Pellet {
  from: T.Vector3
  finished: boolean
}

interface Bolt {
  shot: Shot
  direction: T.Vector3
  travelled: number
  mesh: T.Group
  rays: Pellet[]
  age: number
}

const V = T.Vector3
const screenCenter = new T.Vector2()
const rayLimit = 56
const laserMat = new T.LineBasicMaterial({
  color: cyan,
  transparent: true,
  opacity: 0.34,
  blending: T.AdditiveBlending,
  depthWrite: false,
})
const dotMat = new T.MeshBasicMaterial({ color: 0xc5ffff, fog: false })

function laser(scene: T.Scene) {
  const root = group(scene)
  const line = new T.Line(new T.BufferGeometry().setFromPoints([new V(), new V()]), laserMat)
  line.frustumCulled = false
  root.add(line)
  const point = group(root)
  rock(point, dotMat, 0, 0, 0, 1, 1, 1)
  glow(point, cyan, 0, 0, 0, 6.5, 6.5, 1)
  return { root, line, point }
}

function projectile(scene: T.Scene) {
  const mesh = group(scene)
  box(mesh, light(0xddffff), 0, 0, 0, 1, 0.037, 0.082)
  box(
    mesh,
    new T.MeshBasicMaterial({
      color: cyan,
      transparent: true,
      opacity: 0.39,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    0,
    0,
    0.21,
    1,
    0.068,
    0.44
  )
  glow(mesh, cyan, 0, 0, 0, 1.6, 0.98, 0.98)
  return mesh
}

export class Combat {
  private readonly targets = new Map<T.Object3D, Enemy>()
  private readonly ray = new T.Raycaster()
  private readonly aim = new V()
  private readonly scratch = new V()
  private readonly sight: ReturnType<typeof laser>[]
  private readonly debris: Debris[] = []
  private readonly bolts: Bolt[] = []
  private readonly pulses: StasisBolt[] = []
  private readonly pool: T.Group[] = []
  private readonly particles: T.Mesh[] = []
  private readonly live: T.Object3D[] = []
  private readonly intersections: T.Intersection[] = []

  private readonly devices = new Map<T.Object3D, Interactables>()
  private readonly surfaces = new Set<T.Object3D[]>()

  constructor(
    private readonly scene: T.Scene,
    private readonly camera: T.Camera,
    private readonly pickups: Pickups,
    private readonly floors: readonly Surface[],
    private readonly bus: EventBus
  ) {
    this.sight = [laser(scene), laser(scene), laser(scene)]

    this.sight.forEach((s) => (s.root.visible = false))
  }

  registerDevices(room: Interactables) {
    for (const target of room.targets) this.devices.set(target, room)
    this.registerSurfaces(room.targets)
  }

  unregisterDevices(room: Interactables) {
    for (const [obj, owner] of this.devices) if (owner === room) this.devices.delete(obj)
    this.unregisterSurfaces(room.targets)
  }

  registerSurfaces(targets: T.Object3D[]) {
    this.surfaces.add(targets)
  }

  unregisterSurfaces(targets: T.Object3D[]) {
    this.surfaces.delete(targets)
    this.intersections.length = 0
  }

  register(enemy: Enemy) {
    for (const hitbox of enemy.mesh.hitboxes) this.targets.set(hitbox, enemy)
  }

  unregister(enemy: Enemy) {
    for (const hitbox of enemy.mesh.hitboxes) this.targets.delete(hitbox)
    this.live.length = this.intersections.length = 0
    // Detached joints outlive their tumble timer. Reparent all of them before disposal.
    const joints = Object.values(enemy.mesh.joints)
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const piece = this.debris[i]!
      if (piece.limb && joints.some((j) => j === piece.obj)) this.debris.splice(i, 1)
    }
    enemy.reset()
  }

  reset() {
    this.live.length = this.intersections.length = 0
    this.sight.forEach((s) => (s.root.visible = false))
    for (const b of this.bolts) this.recycle(b)
    this.bolts.length = 0
    for (const d of this.debris) if (!d.limb) this.recycleSpark(d.obj)
    this.debris.length = 0
    for (const pulse of this.pulses) pulse.reset()
  }

  private recycle(bolt: Bolt) {
    bolt.mesh.visible = false
    this.pool.push(bolt.mesh)
  }

  private recycleSpark(spark: T.Object3D) {
    spark.visible = false
    this.particles.push(spark as T.Mesh)
  }

  private cast(from: T.Vector3, dir: T.Vector3, objects: T.Object3D[], far = rayLimit) {
    this.ray.set(from, dir)
    this.ray.far = far
    this.intersections.length = 0
    return this.ray.intersectObjects(objects, false, this.intersections)[0]
  }

  private trace(from: T.Vector3, dir: T.Vector3, far = rayLimit) {
    let hit = this.cast(from, dir, this.live, far)
    for (const surfaces of this.surfaces) hit = this.cast(from, dir, surfaces, hit?.distance ?? far) ?? hit
    return hit
  }

  private emit(shot: Shot, { fire, stasis }: Actions, show: boolean) {
    this.ray.setFromCamera(screenCenter, this.camera)
    const dir = this.ray.ray.direction
    const origin = this.ray.ray.origin
    const center = this.trace(origin, dir)
    this.aim.copy(origin).addScaledVector(dir, center?.distance ?? rayLimit)
    const direction = this.aim.sub(shot.origin).normalize()
    // At point blank range the weapon may extend beyond the target.
    if (direction.dot(dir) < 0.25) {
      shot.origin.copy(origin)
      direction.copy(dir)
    }
    if (stasis) {
      let pulse = this.pulses.find((p) => !p.remaining)
      if (!pulse) {
        pulse = new StasisBolt(this.scene)
        this.pulses.push(pulse)
      }
      pulse.launch(shot.origin, direction)
      this.bus.emit('stasisCast')
    }
    const rays: Pellet[] = []
    for (const [i, laser] of this.sight.entries()) {
      const from = shot.origin.clone().addScaledVector(shot.axis, (i - 1) * shot.spacing)
      if (show) {
        const hit = this.trace(from, direction)
        const distance = hit?.distance ?? rayLimit
        const pos = laser.line.geometry.getAttribute('position')
        laser.point.position.copy(from).addScaledVector(direction, Math.max(0, distance - 0.035))
        laser.point.scale.setScalar(0.014 + 0.0026 * distance)
        laser.point.visible = !!hit
        pos.setXYZ(0, from.x, from.y, from.z)
        pos.setXYZ(1, ...laser.point.position.toArray())
        pos.needsUpdate = true
      }
      if (fire) rays.push({ from, finished: false })
    }
    if (!fire) return
    const mesh = this.pool.pop() ?? projectile(this.scene)
    mesh.visible = true
    mesh.position.copy(shot.origin)
    mesh.scale.x = shot.spacing * 2 + 0.074
    mesh.quaternion.setFromRotationMatrix(
      new T.Matrix4().makeBasis(
        shot.axis,
        new V().crossVectors(shot.axis, direction).normalize(),
        direction.clone().negate()
      )
    )
    this.bolts.push({ shot, direction: direction.clone(), travelled: 0, mesh, rays, age: 0 })
  }

  private advanceStasis(pulse: StasisBolt, dt: number) {
    const distance = Math.min(pulse.remaining, dt * pulse.speed)
    const hit = this.trace(pulse.root.position, pulse.direction, distance)
    if (hit) {
      this.targets.get(hit.object)?.freeze()
      this.devices.get(hit.object)?.freeze(hit.object)
      pulse.reset()
      return
    }
    pulse.root.position.addScaledVector(pulse.direction, distance)
    pulse.remaining -= distance
    if (!pulse.remaining) pulse.reset()
  }

  private burst(point: T.Vector3, blood: boolean, count: number) {
    for (let i = 0; i < count; i++) {
      const spark = this.particles.pop() ?? rock(this.scene, light(cyan), 0, 0, 0, 1, 1, 1)
      spark.visible = true
      spark.material = blood ? light(i % 4 === 0 ? 0xff7823 : 0x951717) : light(i % 2 ? 0xffc365 : cyan)
      spark.position.copy(point)
      spark.scale.setScalar(0.009 + Math.random() * (blood ? 0.036 : 0.016))
      spark.scale.y *= 2.24
      this.debris.push({
        obj: spark,
        velocity: new V(Math.random() - 0.5, Math.random() * 0.85, Math.random() - 0.5).multiplyScalar(5.2),
        tumble: new V(Math.random(), Math.random(), Math.random()).multiplyScalar(15),
        ttl: 0.22 + Math.random() * 0.55,
        limb: false,
      })
    }
  }

  private hit(hit: T.Intersection, shot: Shot) {
    const enemy = this.targets.get(hit.object)
    if (!enemy || enemy.dead) return
    const id: Part = hit.object.userData.part
    const sever = enemy.hit(id, shot.damage)
    this.burst(hit.point, true, sever ? 25 : 6)
    if (!sever) return
    const obj = enemy.mesh.joints[id]
    this.scene.attach(obj)
    const side = id.startsWith('left') ? 1 : -1
    this.debris.push({
      obj,
      velocity: new V(2 * side, 2.4, -1.56),
      tumble: new V(6, 3, side * 7),
      ttl: 3,
      limb: true,
    })
  }

  private advance(bolt: Bolt, dt: number) {
    const next = Math.min(rayLimit, bolt.travelled + dt * bolt.shot.speed)
    let farthest = 0
    for (const ray of bolt.rays) {
      if (ray.finished) continue
      const from = this.scratch.copy(ray.from).addScaledVector(bolt.direction, bolt.travelled)
      // A supply case may shatter while the bolt is in flight. Sweep current surfaces too.
      const hit = this.trace(from, bolt.direction, next - bolt.travelled)
      if (hit) {
        if (this.targets.has(hit.object)) this.hit(hit, bolt.shot)
        else if (this.devices.get(hit.object)?.shoot(hit.object)) this.burst(hit.point, false, 32)
        else if (!this.pickups.breakCase(hit.object)) {
          this.burst(hit.point, false, 5)
          this.bus.emit('impact')
        }
      }
      ray.finished = !!hit || next >= rayLimit
      farthest = Math.max(farthest, hit ? bolt.travelled + hit.distance : next)
    }
    if (farthest > 0) bolt.mesh.position.copy(bolt.shot.origin).addScaledVector(bolt.direction, farthest)
    bolt.travelled = next
    bolt.age += dt
    return bolt.age > 0.046 && bolt.rays.every((ray) => ray.finished)
  }

  update(dt: number, player: Player, actions: Actions) {
    this.live.length = 0
    for (const [obj, enemy] of this.targets) {
      if (!enemy.dormant && !enemy.dead && !enemy.severed.has(obj.userData.part)) this.live.push(obj)
    }
    const show = player.aim > 0.42
    this.sight.forEach((s) => (s.root.visible = show))
    if (show || actions.fire || actions.stasis) this.emit(player.weapon.trajectory(), actions, show)
    for (const pulse of this.pulses) if (pulse.remaining) this.advanceStasis(pulse, dt)
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i]!
      if (this.advance(b, dt)) {
        this.recycle(b)
        this.bolts.splice(i, 1)
      }
    }
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i]!
      d.ttl -= dt
      d.velocity.y -= 11 * dt
      d.obj.position.addScaledVector(d.velocity, dt)
      d.obj.rotateX(d.tumble.x * dt).rotateZ(d.tumble.z * dt)
      const floor = floorHeight(d.obj.position.x, d.obj.position.z, this.floors)
      if (d.obj.position.y < floor + 0.12 && d.limb) {
        d.obj.position.y = floor + 0.12
        d.obj.rotation.x = Math.PI / 2
        d.obj.rotation.z = 0
        d.velocity.multiplyScalar(0.25)
        d.tumble.setScalar(0)
        d.ttl = 0
      }
      if (d.ttl <= 0 || d.obj.position.y < floor) {
        if (!d.limb) this.recycleSpark(d.obj)
        this.debris.splice(i, 1)
      }
    }
  }
}
