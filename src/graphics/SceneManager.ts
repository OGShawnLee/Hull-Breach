import * as T from 'three'
import type { WorldStream } from '../world/WorldStream'
import { haze, randomSource } from './Materials'
import type { SuitLight } from '../game/Player'
import { clearance } from '../physics/Collision'
import type { EventBus } from '../core/EventBus'

const V = T.Vector3
const origin = new V()
const forward = new V()
const lateral = new V()
const suitLayer = 1

function flashlight() {
  const g = new T.Group()
  const lamp = new T.SpotLight(0xd4e7e6, 9, 8, 0.61, 0.74, 0.72)
  lamp.position.set(0, 0, 0)
  lamp.target.position.z = -1
  g.add(lamp, lamp.target)
  // Fade the light volume along its length and around the cone silhouette.
  const geometry = new T.CylinderGeometry(0.012, 1, 1, 32, 1, true)
  geometry.translate(0, -0.5, 0).rotateX(Math.PI / 2)
  const beam = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      uniforms: { focus: { value: 0 } },
      vertexShader: `
      varying vec3 n, v;
      varying float falloff;
      void main(){
        vec4 p = modelViewMatrix * vec4(position,1.);
        n = normalMatrix * normal;
        v = -p.xyz;
        falloff = uv.y;
        gl_Position = projectionMatrix * p;
      }`,
      fragmentShader: `
      uniform float focus;
      varying vec3 n, v;
      varying float falloff;
      void main(){
        float facing = abs(dot(normalize(n),normalize(v)));
        gl_FragColor=vec4(0.67,0.83,0.8,mix(0.12,0.22,focus)*falloff*falloff*(1.-smoothstep(.88,1.,falloff))*smoothstep(0.,.22,facing));
      }`,
    })
  )
  g.add(beam)
  const axis = new V(0, 0, -1)
  function setBeam(focus: number, angle: number, range: number) {
    lamp.angle = angle
    lamp.distance = range
    lamp.penumbra = 0.74 - 0.28 * focus
    lamp.intensity = 9 + focus * 23
    const length = range * 0.67
    const radius = Math.tan(angle * 0.84) * length
    beam.scale.set(radius, radius, length)
    beam.material.uniforms.focus!.value = focus
  }
  function aim(light: SuitLight) {
    g.position.copy(light.origin)
    g.quaternion.setFromUnitVectors(axis, light.direction)
    setBeam(light.focus, light.angle, light.range)
  }
  setBeam(0, 0.61, 8)
  return { root: g, aim }
}

export class SceneManager {
  readonly renderer = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
  readonly scene = new T.Scene()
  readonly camera = new T.PerspectiveCamera(60, 1, 0.038, 75)
  private readonly lamps = Array.from({ length: 3 }, () => new T.PointLight(0xffffff, 0, 8, 1.7))
  private readonly near = this.lamps.slice(0, 2)
  private readonly ahead = this.lamps.slice(2)
  private readonly unlit: T.PointLight[] = []
  private playerZ = 0
  private readonly sky = new T.HemisphereLight(0xb2c6c2, 0x736457, 0.108)
  private readonly key = new T.DirectionalLight(0xa9c2bf, 0.21)
  private readonly fog = new T.FogExp2(0x0b1213, 0.055)
  private readonly flash = new T.PointLight(0x94efe3, 0, 5)
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private kick = 0
  private shake = 0
  private readonly torch = flashlight()
  private readonly fill = new T.PointLight(0xb6d6cd, 1.7, 4)
  private readonly rim = new T.PointLight(0xc47b59, 5, 4)
  private readonly dust: T.Points
  private readonly sparks: T.Points
  private readonly sparksOrigin = new V()
  private nativeRatio = 1
  private sampleTime = 0
  private samples = 0
  private stable = 0
  private adjusted = false
  private lastChange = 0

  constructor(host: HTMLElement, bus: EventBus) {
    bus.on('sever', () => (this.shake = Math.max(this.shake, 0.56)))
    bus.on('hurt', () => (this.shake = 1))
    const renderer = this.renderer
    host.append(renderer.domElement)
    const resize = () => {
      this.camera.aspect = innerWidth / innerHeight
      this.camera.updateProjectionMatrix()
      this.nativeRatio = Math.min(1.65, devicePixelRatio, Math.sqrt(2250000 / (innerWidth * innerHeight)))
      renderer.setPixelRatio(
        Math.min(Math.max(devicePixelRatio, 1.4), Math.sqrt(2600000 / (innerWidth * innerHeight)))
      )
      this.adjusted = false
      this.sampleTime = this.stable = 0
      renderer.setSize(innerWidth, innerHeight)
      if (this.dust) renderer.render(this.scene, this.camera)
    }
    resize()
    window.addEventListener('resize', resize)
    this.scene.background = new T.Color(0x0b1213)
    this.scene.fog = this.fog
    this.key.position.set(-4, 7, -6)
    const rand = randomSource(99)
    const points = new T.BufferGeometry()
    const specks = Array.from({ length: 1050 }, () => [rand() - 0.5, rand(), -rand()])
    points.setAttribute('position', new T.Float32BufferAttribute(specks.flat(), 3))
    this.dust = new T.Points(
      points,
      new T.PointsMaterial({
        map: haze,
        color: 0xb4c8bf,
        transparent: true,
        opacity: 0.53,
        depthWrite: false,
        size: 0.029,
        blending: T.AdditiveBlending,
      })
    )
    this.sparks = new T.Points(
      new T.BufferGeometry(),
      new T.PointsMaterial({
        map: haze,
        size: 0.082,
        color: 0xc4835c,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      })
    )
    this.sparks.frustumCulled = false
    this.sparks.geometry.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(31 * 3), 3))
    this.scene.add(
      ...this.lamps,
      this.sky,
      this.key,
      this.torch.root,
      this.fill,
      this.rim,
      this.flash,
      this.dust,
      this.sparks
    )
  }

  /** Near a wall, hide the suit without hiding the projection attached after this call. */
  addSuit(root: T.Group) {
    root.traverse((part) => part.layers.set(suitLayer))
    this.camera.layers.enable(suitLayer)
    this.scene.add(root)
  }

  muzzleFlash(position: T.Vector3) {
    this.flash.position.copy(position)
    this.flash.intensity = 9
    this.kick = 1
  }

  reset() {
    this.kick = this.shake = this.flash.intensity = 0
    this.fog.density = 0.055
    this.sky.intensity = 0.108
    this.key.intensity = 0.21
  }

  /** Coarse resolution steps, with hysteresis to avoid frequent buffer reallocations. */
  pace(dt: number, browsing: boolean) {
    const area = innerWidth * innerHeight
    const max = this.nativeRatio
    // Preserve the resolution needed to read the projected key labels.
    const min = Math.min(max, Math.sqrt((browsing ? 1000000 : 256000) / area))
    if (browsing && this.renderer.getPixelRatio() < min) this.setScale(min)
    if (!this.adjusted) {
      this.adjusted = true
      this.setScale(Math.min(max, Math.sqrt(1130000 / area)))
      this.samples = -8
    }
    if (++this.samples <= 0) return
    this.sampleTime += dt
    if (this.samples < 32) return
    const mean = this.sampleTime / this.samples
    this.samples = this.sampleTime = 0
    const scale = this.renderer.getPixelRatio()
    if (mean > 0.0178) {
      this.stable = 0
      this.setScale(Math.max(min, scale * T.MathUtils.clamp(Math.sqrt(0.0145 / mean), 0.69, 0.91)))
      this.lastChange = performance.now()
    } else if (mean < 0.01695 && ++this.stable >= 12 && performance.now() - this.lastChange > 12000) {
      this.setScale(Math.min(max, scale * 1.065))
      this.stable = 0
    }
  }

  private setScale(scale: number) {
    if (Math.abs(this.renderer.getPixelRatio() - scale) < 0.005) return
    this.renderer.setPixelRatio(scale)
    this.samples = -4
  }

  view(
    position: T.Vector3,
    yaw: number,
    pitch: number,
    aim: number,
    bob: number,
    boxes: readonly T.Box3[],
    title: boolean,
    time: number,
    dt: number,
    light: SuitLight,
    pointer: { x: number; y: number },
    projection: number,
    sit: number
  ) {
    const cam = this.camera
    this.playerZ = position.z
    if (title) {
      const ratio = T.MathUtils.clamp(cam.aspect, 0.58, 2.4)
      cam.position
        .copy(position)
        .add(
          origin.set(
            -0.325 * ratio + pointer.x * 0.103,
            1.518 + pointer.y * 0.064,
            1.91 + 0.025 * Math.sin(time * 0.39)
          )
        )
      cam.rotation.set(
        -0.085 - 0.017 * pointer.y,
        0.069 * ratio + pointer.x * 0.019 + 0.006 * Math.sin(time * 0.33),
        0,
        'YXZ'
      )
      cam.fov = 50 + Math.max(0, 1.38 - ratio) * 17
      this.fill.position.copy(position).add(origin.set(-0.88, 2.51, 0.64))
      this.rim.position.copy(position).add(origin.set(0.93, 2.12, -0.62))
      this.rim.intensity = 15
      this.fill.intensity = 2.66
      this.torch.root.position.copy(position).add(origin.set(-0.34, 1.536, -0.31))
      this.torch.root.rotation.set(-0.12, 0.079, 0, 'YXZ')
    } else {
      const blend = (normal: number, inspecting: number) => T.MathUtils.lerp(normal, inspecting, projection)
      cam.fov = blend(63 - 13 * aim + 10 * sit, 50)
      // A short rise keeps the first shot on target. Offsets never accumulate into player look.
      const kick = this.reduced.matches ? 0 : 0.048 * this.kick * (1 - this.kick)
      const shake = this.reduced.matches ? 0 : 0.011 * this.shake
      this.kick = Math.max(0, this.kick - dt * 7)
      this.shake = Math.max(0, this.shake - dt * 5.8)
      cam.rotation.set(
        blend(pitch, -0.055) + kick + shake * Math.sin(time * 105),
        yaw + 0.08 * sit + 0.622 * projection + shake * Math.cos(time * 132),
        0,
        'YXZ'
      )
      lateral.set(1, 0, 0).applyQuaternion(cam.quaternion)
      cam.getWorldDirection(forward)
      origin.copy(position)
      // Swing around the right shoulder so the visor and the chest lens share the frame.
      origin.y += blend(1.702 + 0.063 * (1 - aim) + bob, 1.39) - 0.31 * sit
      cam.position
        .copy(origin)
        .addScaledVector(lateral, blend(0.86 - 0.056 * aim, Math.min(0.84, cam.aspect * 0.43)))
        .addScaledVector(forward, blend(-2.15 + aim * 0.86, -1.34))
      // Keep the boom above the backrest as the seated view tilts up to the canopy.
      cam.position.y = T.MathUtils.lerp(cam.position.y, origin.y, sit)
      const length = clearance(origin, cam.position, boxes, 0.146)
      cam.position
        .sub(origin)
        .setLength(Math.max(0.02, length - 0.025))
        .add(origin)
      if (length > 1.04) cam.layers.enable(suitLayer)
      else cam.layers.disable(suitLayer)
      cam.position.y = T.MathUtils.clamp(cam.position.y, position.y + 0.24, position.y + 3.71)
      // Reuse the suit lights for soft projector spill and a warm edge on the backplate.
      this.fill.position
        .copy(position)
        .addScaledVector(forward, blend(-1.18, 0.12))
        .addScaledVector(lateral, 1.04 * projection)
      this.fill.position.y = position.y + blend(2.37, 1.76)
      this.rim.position.copy(position).addScaledVector(lateral, -1.27).addScaledVector(forward, -projection)
      this.rim.position.y = position.y + blend(2.04, 2.52)
      this.rim.color.setHex(0xc47b59)
      this.rim.intensity = blend(0.66, 20)
      this.fill.intensity = blend(0.43, 8)
      this.torch.aim(light)
    }
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
  }

  draw(t: number, dt: number, world: WorldStream) {
    const { active, next, locked } = world
    const { level } = active
    const garden = level.kind === 'arboretum'
    const connected = next.kit.root.visible
    const entering = connected && next.level.kind === 'arboretum'
    // Follow the player's feet so turning the camera at the hatch cannot change the mix.
    const distance = this.playerZ - next.level.entryZ
    const approach = entering ? 1 - T.MathUtils.smoothstep(distance, 0, 5) : 0
    // The same three fixtures return to corridor range as soon as the room changes.
    for (const lamp of this.lamps) lamp.distance = 8
    const blackout = level.scenario === 'blackout' && !active.devices?.power
    const sky = blackout ? 0.012 : active.devices?.power ? 0.24 : 0.108
    const key = blackout ? 0.014 : 0.21
    const fog = garden
      ? 0.031
      : level.scenario === 'hull_stress'
      ? 0.091
      : level.kind === 'reactor_walkway'
      ? 0.077
      : blackout
      ? 0.064
      : 0.055
    const { damp, lerp } = T.MathUtils
    this.fog.density = damp(this.fog.density, lerp(fog, 0.031, approach), 4.8, dt)
    this.sky.intensity = damp(
      this.sky.intensity,
      lerp(sky, next.devices?.power ? 0.24 : 0.108, approach),
      4.8,
      dt
    )
    this.key.intensity = damp(this.key.intensity, lerp(key, 0.21, approach), 4.8, dt)

    const z = this.camera.position.z
    if (entering) {
      // Lamps 0 and 1 stay on the canopy and skylight through promotion. Move the third
      // from the old hatch to the far exit only at zero intensity, before the rear seal.
      const crossed = distance <= 0
      active.kit.update(t, z, crossed ? this.unlit : this.ahead, locked, active.devices?.power)
      next.kit.update(t, z, crossed ? this.lamps : this.near, false, next.devices?.power)
      this.lamps[2]!.intensity *= T.MathUtils.smoothstep(Math.abs(distance), 0, 2)
    } else {
      active.kit.update(t, z, connected && !garden ? this.near : this.lamps, locked, active.devices?.power)
      if (connected)
        next.kit.update(t, z, garden ? this.unlit : this.ahead, next.level.scenario === 'quarantine')
    }
    this.dust.scale.set(level.width, level.height, level.bays * level.bayLength)
    this.dust.position.set(
      Math.sin(t * 0.19) * 0.42,
      Math.sin(t * 0.32) * 0.23,
      level.entryZ + Math.cos(t * 0.25) * 0.47
    )
    this.sparksOrigin.set(-level.width * 0.146, level.height - 0.72, level.entryZ - level.bayLength * 2.1)
    this.sparks.visible = !blackout && !garden
    const sparks = this.sparks.geometry.getAttribute('position')
    this.sparks.position.copy(this.sparksOrigin)
    for (let i = 0; i < sparks.count; i++) {
      const f = (t * 0.81 + Math.sin(i * 828) * 0.17 + 4 + (i % 3) * 0.86) % 3.3
      sparks.setXYZ(
        i,
        -f * (0.01 + Math.cos(i * 4.67)),
        f * (Math.sin(i * 4.1) - f * 4.6),
        f * Math.cos(i * 8)
      )
    }
    sparks.needsUpdate = true
    this.renderer.render(this.scene, this.camera)
    this.flash.intensity = Math.max(0, this.flash.intensity - dt * 180)
  }
}
