import * as T from 'three'
import {
  batch,
  box,
  bronze,
  cyan,
  glow,
  group,
  iron,
  light,
  part,
  plate,
  rod,
  rubber,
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
function shell(parent: T.Group, color: number | T.Material, depth: number, profile: Profile, arc = 2 * PI) {
  const rings = profile.map(([r, y]) => new T.Vector2(r, y))
  const geo = new T.LatheGeometry(rings, 12, PI - arc / 2, arc)
  return part(parent, geo, color, 0, 0, 0, 1, 1, depth)
}

function helmet(parent: T.Group) {
  const h = group(parent, 0, 1.694, -0.048)
  shell(h, graphite, 1.12, [
    [0, -0.143],
    [0.103, -0.142],
    [0.145, -0.069],
    [0.151, 0.06],
    [0.13, 0.123],
    [0.08, 0.15],
    [0, 0.154],
  ])
  shell(h, steel, 1.14, [
    [0.151, 0.042],
    [0.157, 0.054],
    [0.141, 0.112],
    [0.102, 0.15],
    [0.053, 0.16],
    [0, 0.16],
  ])
  shell(
    h,
    0x071314,
    1.23,
    [
      [0.14, -0.079],
      [0.158, -0.053],
      [0.156, 0.044],
      [0.15, 0.056],
    ],
    3.72
  )
  shell(
    h,
    light(cyan),
    1.24,
    [
      [0.16, -0.006],
      [0.16, 0.009],
    ],
    3.72
  )
  shell(
    h,
    oxide,
    1.23,
    [
      [0.144, -0.092],
      [0.154, -0.073],
      [0.156, -0.06],
    ],
    3.72
  )
  for (const s of [-1, 1]) {
    const ear = group(h, s * 0.132, -0.007, 0.067)
    ear.rotation.set(0, 0, (-s * PI) / 2)
    rod(ear, rubber, 0, 0, 0, 0.051, 0.039, 10)
    rod(ear, bronze, 0, 0.02, 0, 0.038, 0.009, 10)
    glow(h, cyan, s * 0.161, 0, -0.036, 0.18, 0.085, 0.54)
  }
  batch(h)
  return h
}

function arm(parent: T.Group, s: number) {
  const upper = group(parent, s * 0.242, 1.411, 0)
  shell(upper, cloth, 1.08, [
    [0, -0.362],
    [0.074, -0.336],
    [0.091, -0.17],
    [0.095, 0.009],
    [0.058, 0.056],
    [0, 0.071],
  ])
  const cap = group(upper, s * 0.014, -0.01, 0)
  cap.rotation.z = -s * 0.11
  shell(cap, steel, 1.23, [
    [0.106, -0.119],
    [0.113, -0.062],
    [0.105, 0.024],
    [0.071, 0.077],
    [0, 0.092],
  ])
  shell(cap, oxide, 1.235, [
    [0.108, -0.128],
    [0.113, -0.103],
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
  time: number
  stride: number
  speed: number
  forward: number
  strafe: number
  turn: number
  sprint: number
  aim: number
  pitch: number
  recoil: number
  reload: number
  hurt: number
}

export class PlayerMesh {
  readonly root = new T.Group()
  private readonly waist = group(this.root, 0, 0.94, 0)
  private readonly body = group(this.waist, 0, -0.94, 0)
  private readonly head = helmet(this.body)
  private readonly left = arm(this.body, -1)
  private readonly right = arm(this.body, 1)
  readonly grip = group(this.right.hand, 0, -0.055, 0)
  private readonly legs = [leg(this.root, 1), leg(this.root, -1)]
  private readonly reachVector = new T.Vector3()
  private readonly elbow = new T.Vector3()
  private readonly bendNormal = new T.Vector3()
  private readonly shoulderTurn = new T.Quaternion()
  private readonly wristTurn = new T.Quaternion()
  private readonly cells: T.Mesh[] = []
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
    const breath = sin(t * 1.63)
    this.waist.position.y = 0.94 + 0.005 * breath
    this.waist.rotation.set(-0.063 - 0.011 * breath, 0.072 + 0.024 * sin(t * 0.77), 0.012)
    this.head.rotation.set(0.012 + 0.036 * sin(t * 1.17), 0.65 + 0.081 * sin(t * 0.57), -0.058)
    this.left.upper.rotation.set(-0.107 + 0.038 * breath, 0, -0.122)
    this.left.fore.rotation.x = 0.37
    this.right.upper.rotation.set(0.06, 0, 0.145)
    this.right.fore.rotation.x = 0.28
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
    const { time: t, stride, speed, aim, pitch, recoil, reload, sprint, hurt } = m
    const breath = sin(t * 2.36) + 0.19 * sin(t * 4.72)
    const lateral = sin(stride) * speed
    const roll = lateral * m.forward
    const landing = (1 - cos(2 * stride)) * speed * 0.012
    const working = sin(PI * reload)
    const reach = T.MathUtils.smoothstep(reload, 0.03, 0.33) * (1 - T.MathUtils.smoothstep(reload, 0.72, 1))
    const lift = 0.005 * breath - landing - 0.058 * hurt - 0.031 * sprint
    this.waist.position.set(lateral * 0.023, 0.94 + lift, 0)
    this.waist.rotation.set(
      -0.047 - 0.126 * sprint + 0.078 * recoil + 0.16 * hurt - 0.055 * working,
      0.03 + 0.048 * roll + 0.14 * m.turn - 0.095 * aim,
      0.023 * lateral - 0.05 * m.strafe - 0.095 * hurt
    )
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
    this.right.fore.rotation.x = 1.054 + 0.091 * aim + 0.28 * working + 0.14 * sprint + 0.064 * recoil
    this.right.hand.rotation.set(0.078 * recoil, 0, -0.58 * working)
    this.support(brace + reach, reload)
    // Place the feet along the movement vector and bend each knee through the return step.
    for (const { thigh, shin, foot, s } of this.legs) {
      const phase = stride + (s === 1 ? 0 : PI)
      const travel = cos(phase) * speed
      const swing = Math.max(0, -sin(phase)) * speed
      const knee = 0.138 + (0.64 + 0.28 * sprint) * swing + 0.1 * speed
      thigh.position.y = 0.905 + Math.min(0, lift) * 0.59 - 0.038 * travel * travel
      thigh.rotation.set(
        0.51 * travel * m.forward + knee * 0.5,
        -s * 0.05,
        0.39 * travel * m.strafe + 0.033 * s
      )
      shin.rotation.x = -knee
      foot.rotation.x = knee - thigh.rotation.x - 0.28 * swing
      foot.rotation.z = -thigh.rotation.z
    }
  }
}
