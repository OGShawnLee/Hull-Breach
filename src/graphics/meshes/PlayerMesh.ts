import * as T from 'three'
import {
  batch,
  box,
  bronze,
  canvasMap,
  cyan,
  glow,
  group,
  iron,
  light,
  panel,
  part,
  plate,
  rod,
  rubber,
  shipMark,
  stain,
  trim,
} from '../Materials'

const cloth = 0x303431,
  graphite = 0x383d3c,
  steel = 0x636862,
  oxide = 0x935a42
const { sin, cos, PI } = Math
type Profile = [radius: number, height: number][]

// Closed, tapered shells let one continuous silhouette express each piece of the suit.
function shell(parent: T.Group, color: number, depth: number, profile: Profile) {
  const rings = profile.map(([r, y]) => new T.Vector2(r, y))
  const geo = new T.LatheGeometry(rings, 12)
  return part(parent, geo, color, 0, 0, 0, 1, 1, depth)
}

// Orient cut-corner plates horizontally. The visor wraps around the same planes as the cheek guards.
function band(
  parent: T.Group,
  color: number | T.Material,
  y: number,
  z: number,
  width: number,
  height: number,
  depth: number
) {
  plate(parent, color, 0, y, z, width, depth, height, 0.19).rotateX(-PI / 2)
}

function helmet(parent: T.Group) {
  const h = group(parent, 0, 1.696, -0.039)
  h.scale.set(0.88, 0.98, 0.91)
  band(h, graphite, -0.003, 0.006, 0.276, 0.261, 0.294)
  band(h, steel, 0.105, 0, 0.283, 0.064, 0.311)
  band(h, iron, 0.137, 0, 0.241, 0.039, 0.272)
  band(h, iron, -0.111, -0.017, 0.261, 0.055, 0.289)

  const face = group(h, 0, 0, -0.103)
  face.rotation.x = -0.062
  // Recess the three light pipes between the brow, two louvers and the chin guard.
  band(face, 0x0b1415, -0.003, 0, 0.289, 0.202, 0.139)
  for (const i of [-1, 0, 1]) {
    band(face, light(0x9df5ea), i * 0.061, 0, 0.29, 0.015, 0.152)
    glow(face, cyan, 0, i * 0.061, -0.083, 0.46, 0.087, 0.62)
  }
  for (const s of [-1, 1]) {
    band(face, 0x64483a, s * 0.0305, 0, 0.295, 0.039, 0.17)
    // A single locking rail runs from the crown down each temple.
    const latch = group(h, s * 0.15, 0, -0.048)
    latch.rotation.y = (s * PI) / 2
    plate(latch, rubber, 0, 0, 0, 0.073, 0.227, 0.021)
    plate(latch, bronze, 0, 0.009, 0.012, 0.042, 0.174, 0.012)
    box(latch, steel, 0, 0.038, 0.019, 0.051, 0.023, 0.009)
    box(h, bronze, s * 0.067, 0.156, 0, 0.022, 0.019, 0.29)
    box(h, bronze, s * 0.067, 0.14, -0.161, 0.022, 0.024, 0.077).rotation.x = -0.46
    box(h, bronze, s * 0.067, 0.124, 0.149, 0.022, 0.022, 0.078).rotation.x = 1.02
    box(face, iron, s * 0.067, 0.098, -0.095, 0.022, 0.056, 0.019)
    box(face, bronze, s * 0.063, -0.103, -0.088, 0.019, 0.057, 0.018)
  }
  band(face, 0x795341, 0.097, 0, 0.297, 0.05, 0.175)
  band(face, iron, -0.104, 0, 0.267, 0.063, 0.157)
  plate(h, rubber, 0, -0.006, 0.153, 0.159, 0.112, 0.016)
  for (const y of [-0.034, -0.005, 0.024]) box(h, iron, 0, y, 0.161, 0.131, 0.014, 0.014).rotation.x = -0.26
  batch(h)
  return h
}

function projector(parent: T.Group) {
  const base = group(parent, 0, 1.313, -0.178)
  base.rotation.x = -0.15
  plate(base, rubber, 0, 0, 0, 0.179, 0.135, 0.055, 0.21)
  plate(base, steel, 0, -0.008, -0.032, 0.143, 0.094, 0.044, 0.23)
  plate(base, graphite, 0, -0.005, -0.066, 0.126, 0.057, 0.044)
  for (const s of [-1, 1]) {
    const prong = plate(base, bronze, s * 0.072, 0.017, -0.046, 0.024, 0.109, 0.075)
    prong.rotation.set(-0.31, 0, -s * 0.24)
  }
  box(base, light(cyan), 0, 0.026, -0.069, 0.103, 0.009, 0.029)
  batch(base)
  const lens = group(base, 0, 0.031, -0.069)
  glow(lens, cyan, 0, 0.02, 0, 0.322, 0.24, 0.72)
  return lens
}

// The title insignia shares the chest lens with the in-game inventory.
function insignia(lens: T.Group) {
  const map = canvasMap(192, 192, (c) => {
    const spill = c.createLinearGradient(0, 192, 0, 0)
    spill.addColorStop(0, '#bafffaa0')
    spill.addColorStop(1, '#76efe400')
    c.fillStyle = spill
    c.fill(new Path2D('M0 0H192L147 192H45Z'))
    c.save()
    c.translate(36, 27)
    c.scale(3, 3)
    c.fillStyle = '#acfff3'
    c.fill(new Path2D(shipMark))
    c.restore()
    c.globalCompositeOperation = 'destination-out'
    c.globalAlpha = 0.6
    for (let y = 0; y < 192; y += 9) c.fillRect(0, y, 192, 3)
  })
  const material = new T.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const image = panel(lens, material, 0, 0.071, 0, 0.158, 0.142)
  image.rotation.y = PI
  return image
}

function arm(parent: T.Group, s: number) {
  const upper = group(parent, s * 0.242, 1.411, 0)
  shell(upper, cloth, 1.08, [
    [0, -0.362],
    [0.074, -0.336],
    [0.084, -0.17],
    [0.089, 0.012],
    [0.056, 0.052],
    [0, 0.054],
  ])
  rod(upper, rubber, 0, -0.31, 0, 0.081, 0.075)
  batch(upper)
  const fore = group(upper, 0, -0.338, 0)
  shell(fore, graphite, 1.06, [
    [0, -0.297],
    [0.059, -0.29],
    [0.086, -0.091],
    [0.084, 0.008],
    [0.05, 0.053],
    [0, 0.058],
  ])
  rod(fore, iron, 0, -0.238, 0, 0.074, 0.039)
  rod(fore, bronze, 0, -0.266, 0, 0.071, 0.012)
  batch(fore)
  const hand = group(fore, 0, -0.286, 0)
  plate(hand, rubber, 0, -0.06, 0, 0.103, 0.147, 0.113, 0.24)
  plate(hand, graphite, s * 0.04, -0.055, 0.004, 0.036, 0.102, 0.092)
  plate(hand, cloth, -s * 0.05, -0.049, -0.043, 0.043, 0.081, 0.054)
  batch(hand)
  return { upper, fore, hand }
}

function leg(parent: T.Group, s: number) {
  const thigh = group(parent, s * 0.119, 0.905, 0)
  shell(thigh, cloth, 1.12, [
    [0, -0.427],
    [0.082, -0.4],
    [0.113, -0.15],
    [0.115, 0.027],
    [0, 0.069],
  ])
  rod(thigh, rubber, 0, -0.204, 0, 0.108, 0.045).scale.z *= 1.14
  batch(thigh)
  const shin = group(thigh, 0, -0.405, 0)
  shell(shin, graphite, 1.11, [
    [0, -0.412],
    [0.073, -0.398],
    [0.099, -0.166],
    [0.082, -0.014],
    [0, 0.028],
  ])
  plate(shin, steel, 0, -0.008, -0.061, 0.161, 0.161, 0.112, 0.27)
  rod(shin, bronze, 0, -0.29, 0, 0.093, 0.022)
  batch(shin)
  const foot = group(shin, 0, -0.409, 0)
  plate(foot, rubber, 0, -0.014, -0.054, 0.164, 0.134, 0.298)
  box(foot, cloth, 0, -0.076, -0.054, 0.169, 0.033, 0.302)
  batch(foot)
  return { thigh, shin, foot, s }
}

export interface Motion {
  sit: number
  time: number
  stomp: number
  stride: number
  speed: number
  forward: number
  strafe: number
  turn: number
  sprint: number
  aim: number
  pitch: number
  inspect: number
  recoil: number
  reload: number
  hurt: number
}

export class PlayerMesh {
  readonly root = new T.Group()
  private readonly waist = group(this.root, 0, 0.94, 0)
  private readonly body = group(this.waist, 0, -0.94, 0)
  private readonly head = helmet(this.body)
  private readonly gaze = new T.Quaternion()
  private readonly gazeTarget = new T.Quaternion()
  private readonly look = new T.Euler(0, 0, 0, 'YXZ')
  private readonly sight = new T.Vector3()
  private readonly left = arm(this.body, -1)
  private readonly right = arm(this.body, 1)
  // Keep attachment points outside rigid batches so mounted pieces follow the animated joints.
  readonly mounts = {
    leftShoulder: group(this.left.upper),
    rightShoulder: group(this.right.upper),
    projector: projector(this.body),
  }
  private readonly insignia = insignia(this.mounts.projector)
  readonly grip = group(this.right.hand, 0, -0.055, 0)
  private readonly legs = [leg(this.root, 1), leg(this.root, -1)]
  private readonly reachVector = new T.Vector3()
  private readonly elbow = new T.Vector3()
  private readonly bendNormal = new T.Vector3()
  private readonly shoulderTurn = new T.Quaternion()
  private readonly wristTurn = new T.Quaternion()
  private readonly cells: T.Mesh[] = []
  private readonly arcs: T.BufferGeometry[] = []
  private readonly aura: T.Sprite
  private readonly lit = new T.MeshBasicMaterial({ color: cyan })
  private readonly dim = light(0x13201f)

  constructor() {
    stain(this.root, 0, 0, 0, 1.51, 1.13)
    const suit = group(this.body)
    shell(suit, cloth, 0.76, [
      [0, 0.789],
      [0.176, 0.803],
      [0.211, 0.894],
      [0.168, 1.067],
      [0.223, 1.361],
      [0.187, 1.465],
      [0, 1.51],
    ])
    shell(suit, graphite, 0.776, [
      [0.192, 1.143],
      [0.233, 1.317],
      [0.242, 1.422],
      [0.185, 1.485],
      [0.121, 1.507],
    ])
    shell(suit, steel, 0.788, [
      [0.239, 1.36],
      [0.249, 1.422],
      [0.187, 1.49],
      [0.126, 1.507],
    ])
    rod(suit, rubber, 0, 1.517, 0, 0.121, 0.118, 12)
    rod(suit, oxide, 0, 1.516, 0, 0.156, 0.028, 12)
    rod(suit, iron, 0, 1.542, 0, 0.138, 0.024, 12)
    rod(suit, rubber, 0, 0.976, 0, 0.212, 0.091, 12).scale.z *= 0.79
    plate(suit, bronze, -0.181, 0.977, 0.069, 0.079, 0.088, 0.094)
    const rail = group(suit, 0, 1.259, 0.179)
    rail.rotation.x = 0.098
    plate(rail, iron, 0, 0, 0, 0.123, 0.503, 0.063)
    plate(rail, rubber, 0, 0, 0.03, 0.084, 0.456, 0.028)
    for (const s of [-1, 1]) {
      box(rail, bronze, s * 0.048, 0, 0.034, 0.009, 0.431, 0.012)
      rod(rail, trim, 0, s * 0.236, 0.033, 0.011, 0.012, 6).rotation.x = PI / 2
    }
    batch(suit)
    const spine = group(this.body, 0, 1.259, 0.179)
    spine.rotation.x = 0.098
    for (let j = 0; j < 8; j++)
      this.cells.push(box(spine, this.lit, 0, (j - 3.5) * 0.054, 0.047, 0.052, 0.044, 0.014))
    this.aura = glow(spine, cyan, 0, 0, 0.065, 0.222, 0.95, 0.58)

    // Each arc represents one charge. Keep the draw ranges out of the rigid suit batch.
    const dial = group(this.body, 0.079, 1.389, 0.209)
    dial.rotation.set(0.09, 0.34, 0)
    part(dial, new T.RingGeometry(0.044, 0.108, 36, 1, -PI / 2, PI), rubber, 0, 0, 0)
    for (let i = 0; i < 2; i++) {
      const arc = new T.RingGeometry(0.059, 0.092, 32, 1, ((i - 1) * PI) / 2 + 0.065, PI / 2 - 0.13)
      part(dial, arc.clone(), light(0x254045), 0, 0, 0.003)
      part(dial, arc, light(0x72eaff), 0, 0, 0.005)
      this.arcs.push(arc)
    }
  }

  stasis(energy: number) {
    this.arcs.forEach((arc, i) => {
      const fraction = T.MathUtils.clamp(energy - i, 0, 1)
      arc.setDrawRange(0, Math.floor(fraction * 32) * 6)
    })
  }

  health(hp: number) {
    const color = hp > 50 ? cyan : hp > 25 ? 0xf2ca70 : 0xee4536
    this.lit.color.setHex(color)
    this.aura.material.color.setHex(color)
    this.aura.material.opacity = hp > 0 ? 0.6 : 0
    this.cells.forEach(
      (cell, i) => (cell.material = i < (this.cells.length * hp) / 100 ? this.lit : this.dim)
    )
  }

  idle(t: number) {
    this.root.rotation.y = 2.16
    const breath = sin(t * 1.63)
    this.insignia.visible = true
    this.insignia.material.opacity = 0.82 + 0.09 * sin(t * 2.7) + 0.035 * sin(t * 42)
    this.waist.position.y = 0.94 + 0.005 * breath
    this.waist.rotation.set(-0.063 - 0.011 * breath, 0.072 + 0.024 * sin(t * 0.77), 0.012)
    this.head.rotation.set(-0.052 + 0.036 * sin(t * 1.17), 0.21 + 0.081 * sin(t * 0.57), -0.03)
    this.left.upper.rotation.set(-0.107 + 0.038 * breath, 0, -0.122)
    this.left.fore.rotation.x = 0.37
    this.right.upper.rotation.set(0.06, 0, 0.145)
    this.right.fore.rotation.x = 0.28
  }

  /** Aim the visor's local −Z at the projected cell, independently of the camera and weapon. */
  trackSlot(target: T.Vector3 | undefined, weight: number, dt: number) {
    if (!target) {
      this.gaze.identity()
      return
    }
    const v = this.body.worldToLocal(this.sight.copy(target)).sub(this.head.position)
    this.look.y = T.MathUtils.clamp(Math.atan2(-v.x, -v.z), -1, 1)
    this.look.x = T.MathUtils.clamp(Math.atan2(v.y, Math.hypot(v.x, v.z)), -0.58, 0.36)
    this.gaze.slerp(this.gazeTarget.setFromEuler(this.look), 1 - Math.exp(-16 * dt))
    this.head.quaternion.slerp(this.gaze, weight)
  }

  /** Resolve the support arm in chest space. Keep the elbow below the grip during a reload. */
  private support(weight: number, reload: number) {
    if (weight < 0.001) return
    const { upper, fore } = this.left
    const upperLength = 0.338,
      lowerLength = 0.341
    const target = this.body.worldToLocal(this.grip.getWorldPosition(this.reachVector))
    target.x -= 0.076
    target.y -= 0.032 + Math.sin(reload * PI * 2) * 0.073
    target.z += 0.125 - 0.112 * Math.sin(PI * reload)
    target.sub(upper.position)
    const distance = T.MathUtils.clamp(target.length(), 0.08, upperLength + lowerLength - 0.002)
    target.setLength(distance)
    const along =
      (distance * distance + upperLength * upperLength - lowerLength * lowerLength) / (2 * distance)
    const height = Math.sqrt(Math.max(0, upperLength * upperLength - along * along))
    const pole = this.bendNormal.set(-0.62, -1, 0.25)
    pole.addScaledVector(target, -pole.dot(target) / (distance * distance)).setLength(height)
    const elbow = this.elbow
      .copy(target)
      .multiplyScalar(along / distance)
      .add(pole)
    const down = pole.set(0, -1, 0)
    target.sub(elbow).normalize()
    const turn = this.shoulderTurn.setFromUnitVectors(down, elbow.normalize())
    upper.quaternion.slerp(turn, weight)
    target.applyQuaternion(turn.invert())
    fore.quaternion.slerp(this.wristTurn.setFromUnitVectors(down, target), weight)
  }

  pose(m: Motion) {
    this.insignia.visible = false
    const { time: t, stride, speed, aim, pitch, recoil, reload, sprint, hurt } = m
    const breath = sin(t * 2.36) + 0.19 * sin(t * 4.72)
    const lateral = sin(stride) * speed
    const roll = lateral * m.forward
    const landing = (1 - cos(2 * stride)) * speed * 0.012
    const working = sin(PI * reload)
    const liftBoot =
      T.MathUtils.smoothstep(m.stomp, 0, 0.32) * (1 - T.MathUtils.smoothstep(m.stomp, 0.32, 0.5))
    const slam = T.MathUtils.smoothstep(m.stomp, 0.32, 0.5) * (1 - T.MathUtils.smoothstep(m.stomp, 0.5, 1))
    const reach = T.MathUtils.smoothstep(reload, 0.03, 0.33) * (1 - T.MathUtils.smoothstep(reload, 0.72, 1))
    const lift = 0.005 * breath - landing - 0.058 * hurt - 0.031 * sprint - 0.097 * slam
    this.waist.position.set(lateral * 0.023, 0.94 + lift - 0.31 * m.sit, 0)
    this.waist.rotation.set(
      -0.047 -
        0.126 * sprint +
        0.078 * recoil +
        0.16 * hurt -
        0.055 * working +
        0.09 * liftBoot -
        0.29 * slam,
      0.03 + 0.048 * roll + 0.14 * m.turn - 0.095 * aim,
      0.023 * lateral - 0.05 * m.strafe - 0.095 * hurt
    )
    this.waist.rotation.x -= 0.16 * sin(PI * m.sit)
    this.head.rotation.set(
      pitch * 0.72 + 0.041 + 0.055 * sprint + 0.012 * breath - 0.16 * working - 0.19 * hurt,
      0.11 * m.turn - 0.042 * roll + 0.04 * aim,
      -0.015 * lateral + 0.025 * m.strafe
    )
    // The support hand swings freely until it braces the cutter or works the reload.
    const brace = aim * (1 - reach)
    this.left.upper.rotation.set(
      0.063 +
        0.19 * sprint +
        0.41 * roll * (1 - brace) +
        0.69 * brace +
        0.54 * working +
        pitch * brace * 0.61,
      -0.5 * brace - 0.34 * reach,
      -0.113 + 0.414 * brace + 0.35 * reach
    )
    this.left.fore.rotation.set(
      0.38 + 0.73 * sprint + 0.55 * brace + reach * (0.96 + 0.19 * sin(reload * PI * 4)),
      0,
      0.94 * brace + 1.1 * reach
    )
    this.left.hand.rotation.z = 0.26 * reach
    this.right.upper.rotation.set(
      0.405 + 0.335 * aim + pitch * 0.77 + 0.107 * recoil - 0.123 * working - 0.198 * roll * (1 - aim),
      -0.26 - 0.084 * aim + 0.33 * working,
      0.21 - 0.046 * aim + 0.066 * sprint
    )
    this.right.fore.rotation.x =
      1.054 + 0.091 * aim + 0.28 * working + 0.14 * sprint + 0.064 * recoil - 0.46 * m.inspect
    this.right.hand.rotation.set(0.078 * recoil, 0, -0.58 * working)
    this.support(brace + reach, reload)
    this.left.upper.rotation.x = T.MathUtils.lerp(this.left.upper.rotation.x, 0.4, m.sit)
    this.left.fore.rotation.x = T.MathUtils.lerp(this.left.fore.rotation.x, 1.15, m.sit)
    this.right.upper.rotation.x = T.MathUtils.lerp(this.right.upper.rotation.x, 0.28, m.sit)
    this.right.fore.rotation.x = T.MathUtils.lerp(this.right.fore.rotation.x, 0.78, m.sit)
    // Place the feet along the movement vector and bend each knee through the return step.
    for (const { thigh, shin, foot, s } of this.legs) {
      const phase = stride + (s === 1 ? 0 : PI)
      const travel = cos(phase) * speed
      const swing = Math.max(0, -sin(phase)) * speed
      const knee =
        0.138 + (0.64 + 0.28 * sprint) * swing + 0.1 * speed + (s === 1 ? 1.25 * liftBoot : 0.56 * slam)
      thigh.position.y = 0.905 + Math.min(0, lift) * 0.59 - 0.038 * travel * travel
      thigh.rotation.set(
        0.51 * travel * m.forward + knee * 0.5 + (s === 1 ? 0.69 * liftBoot + 0.39 * slam : 0),
        -s * 0.05,
        0.39 * travel * m.strafe + 0.033 * s
      )
      thigh.position.y = T.MathUtils.lerp(thigh.position.y, 0.6, m.sit)
      thigh.rotation.x = T.MathUtils.lerp(thigh.rotation.x, 1.32, m.sit)
      const bend = T.MathUtils.lerp(knee, 1.32, m.sit)
      shin.rotation.x = -bend
      foot.rotation.x = bend - thigh.rotation.x - 0.28 * swing
      foot.rotation.z = -thigh.rotation.z
    }
  }
}
