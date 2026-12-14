import * as T from 'three'
import { shared, batch, box, glow, group, haze, light, link, rock, stain } from '../Materials'

export const parts = ['torso', 'head', 'leftArm', 'rightArm', 'leftLeg', 'rightLeg'] as const
export type Part = (typeof parts)[number]
const bone = 0xbeb49e,
  sinew = 0x74382d,
  shell = 0x5c433b,
  meat = 0x3d2420
const V = T.Vector3
const sensor = new T.MeshBasicMaterial({ side: T.DoubleSide, visible: false })

shared(sensor)

export class EnemyMesh {
  readonly root = new T.Group()
  private readonly spine = group(this.root, 0, 0.92, 0)
  readonly joints = {
    torso: group(this.spine),
    head: group(this.spine, 0, 0.927, 0.195),
    leftArm: group(this.spine, 0.339, 0.706, 0),
    rightArm: group(this.spine, -0.339, 0.706, 0),
    leftLeg: group(this.spine, 0.174, 0, 0),
    rightLeg: group(this.spine, -0.174, 0, 0),
  }
  readonly hitboxes: T.Mesh[] = []
  private readonly bends = new Map<Part, T.Group>()
  private readonly rest = new Map<Part, T.Vector3>()
  private readonly motes: T.Points
  private skin?: T.MeshPhongMaterial

  constructor() {
    stain(this.root, 0, 0, 0, 2.02, 1.37)
    const { head, torso } = this.joints
    rock(torso, meat, 0, 0.37, 0, 0.286, 0.67, 0.216)
    rock(torso, sinew, 0, 0.592, 0, 0.427, 0.393, 0.251)
    rock(torso, shell, 0, 0.046, 0, 0.292, 0.219, 0.209)
    link(torso, shell, new V(0, 0.663, -0.19), new V(0, 0.981, 0.18), 0.187, 0.64)
    rock(head, bone, 0, 0.064, 0.035, 0.212, 0.233, 0.191)
    rock(head, meat, 0, -0.065, 0.128, 0.144, 0.23, 0.108)
    for (const s of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const y = 0.725 - j * 0.093
        link(
          torso,
          bone,
          new V(s * (0.34 - j * 0.027), y, 0.015),
          new V(s * 0.044, y - 0.117, 0.254 - j * 0.024),
          0.046,
          0.41
        )
        link(
          torso,
          shell,
          new V(s * 0.21, y, -0.032),
          new V(s * (0.54 - j * 0.054), y + 0.31, -0.36),
          0.079,
          0.025
        )
      }
      rock(head, shell, s * 0.095, 0.079, 0.167, 0.121, 0.074, 0.106).rotation.z = 0.33 * s
      rock(head, light(0xeb7651), s * 0.079, 0.053, 0.241, 0.05, 0.023, 0.032)
      glow(head, 0xc35535, s * 0.075, 0.053, 0.27, 0.28, 0.22, 0.84)
      link(head, bone, new V(s * 0.129, 0.028, 0.148), new V(s * 0.074, -0.242, 0.223), 0.061, 0.055)
      const arm = s > 0 ? this.joints.leftArm : this.joints.rightArm
      const elbow = new V(s * 0.405, 0.373, -0.09),
        wrist = new V(s * 0.565, -0.26, 0.21)
      rock(arm, shell, 0, 0, 0, 0.189, 0.175, 0.182)
      link(arm, sinew, new V(), elbow, 0.152, 0.7)
      link(arm, bone, new V(0, 0.082, 0.081), elbow, 0.058, 0.9)
      link(arm, bone, elbow, new V(s * 0.456, 0.819, -0.24), 0.112, 0.02)
      // Build in the original rest coordinates, then hinge the geometry at the elbow.
      const fore = group(arm)
      link(fore, meat, elbow, wrist, 0.133, 0.79)
      link(fore, sinew, elbow, new V(s * 0.663, -0.231, 0.176), 0.103, 0.4)
      for (let j = 0; j < 3; j++) {
        const claw = new V(s * (0.487 - j * 0.068), -0.793 + j * 0.107, 0.632 + j * 0.051)
        link(fore, bone, wrist, claw, 0.095 - j * 0.016, 0.02)
      }
      this.hinge(s > 0 ? 'leftArm' : 'rightArm', fore, elbow)
      const leg = s > 0 ? this.joints.leftLeg : this.joints.rightLeg
      const knee = new V(s * 0.175, -0.393, 0.142),
        heel = new V(s * 0.123, -0.818, -0.036)
      link(leg, shell, new V(), knee, 0.167, 0.75)
      const shin = group(leg)
      link(shin, sinew, knee, heel, 0.113, 0.76)
      rock(leg, bone, knee.x, knee.y, knee.z, 0.127, 0.134, 0.134)
      rock(shin, meat, heel.x, -0.86, 0.044, 0.115, 0.12, 0.27)
      for (let j = 0; j < 3; j++)
        link(shin, bone, heel, new V(heel.x + (j - 1) * 0.104, -0.919, 0.34), 0.054, 0.03)
      this.hinge(s > 0 ? 'leftLeg' : 'rightLeg', shin, knee)
    }
    for (const id of parts) {
      const joint = this.joints[id]
      this.rest.set(id, joint.position.clone())
      batch(joint)
      const s = id.startsWith('left') ? 1 : -1
      const hit = (x: number, y: number, z: number, w: number, h: number, d: number) => {
        const m = box(joint, sensor, x, y, z, w, h, d)
        m.visible = false
        m.userData.part = id
        this.hitboxes.push(m)
        return m
      }
      const bend = this.bends.get(id)
      if (id === 'torso') hit(0, 0.35, 0, 0.578, 0.917, 0.49)
      else if (id === 'head') hit(0, 0.032, 0.093, 0.408, 0.45, 0.35)
      else if (id.endsWith('Leg')) {
        hit(s * 0.096, -0.25, 0.061, 0.335, 0.494, 0.372)
        bend!.attach(hit(s * 0.154, -0.664, 0.034, 0.293, 0.513, 0.329))
      } else {
        hit(s * 0.237, 0.153, 0, 0.645, 0.336, 0.35).rotation.z = s * 0.63
        hit(s * 0.42, 0.568, -0.148, 0.167, 0.429, 0.164).rotation.x = -0.35
        const shaft = hit(s * 0.479, 0.05, 0.064, 0.288, 0.758, 0.32)
        shaft.rotation.x = -0.42
        const claws = hit(s * 0.503, -0.466, 0.394, 0.274, 0.73, 0.282)
        claws.rotation.x = -0.71
        bend!.attach(shaft)
        bend!.attach(claws)
      }
    }
    // Rigid batches normally share one material across the entire deck. Isolate this body.
    this.spine.traverse((node) => {
      if (node instanceof T.Mesh && node.material instanceof T.MeshPhongMaterial) {
        this.skin ??= node.material.clone()
        node.material = this.skin
      }
    })
    const points = Array.from({ length: 56 }, (_, i) => {
      const angle = i * 2.4
      const r = 0.38 + 0.27 * Math.sin(i * 3.03)
      return new V(r * Math.cos(angle), (i % 19) * 0.098 - 0.88, r * Math.sin(angle))
    })
    this.motes = new T.Points(
      new T.BufferGeometry().setFromPoints(points),
      new T.PointsMaterial({
        color: 0x86faff,
        map: haze,
        size: 0.137,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      })
    )
    this.motes.visible = false
    this.spine.add(this.motes)
  }

  stasis(remaining: number) {
    this.motes.visible = remaining > 0
    this.motes.rotation.y = remaining * 1.8
    this.motes.position.y = 0.16 + 0.07 * Math.sin(remaining * 6)
    if (this.skin) {
      this.skin.emissive.setHex(0x258ca2)
      this.skin.emissiveIntensity = Math.min(1, remaining * 4) * (0.84 + 0.16 * Math.cos(remaining * 7))
    }
  }

  private hinge(id: Part, group: T.Group, pivot: T.Vector3) {
    group.position.copy(pivot)
    for (const part of group.children) part.position.sub(pivot)
    batch(group)
    this.bends.set(id, group)
  }

  reset() {
    this.stasis(0)
    this.bends.forEach((bend) => bend.rotation.set(0, 0, 0))
    for (const id of parts) {
      const joint = this.joints[id]
      this.spine.add(joint)
      joint.position.copy(this.rest.get(id)!)
      joint.rotation.set(0, 0, 0)
      joint.scale.setScalar(1)
    }
  }

  pose(
    t: number,
    stride: number,
    pace: number,
    crawl: number,
    attack: number,
    dead: number,
    stagger: number,
    alert = 0,
    strikeSide = 1
  ) {
    const alive = 1 - dead
    const step = Math.sin(stride) * pace * alive
    const drag = Math.cos(stride) * crawl * pace * alive
    const hunch = (1 - alert) * alive
    const breath = Math.sin(t * 3.4) * alive
    const reach = Math.max(0, attack)
    const brace = Math.max(0, -attack)
    const twitch = Math.sin(t * 18) * Math.pow(Math.max(0, Math.cos(t * 2.3)), 9) * alive
    this.spine.position.set(
      0.048 * step + 0.067 * drag,
      T.MathUtils.lerp(
        0.912 - 0.64 * crawl + 0.014 * breath - 0.044 * Math.abs(step) - 0.053 * hunch - 0.075 * brace,
        0.17,
        dead
      ),
      0.16 * reach - 0.058 * brace - 0.078 * stagger
    )
    this.spine.rotation.set(
      T.MathUtils.lerp(
        0.104 + 1.08 * crawl + 0.235 * hunch + 0.026 * breath + attack * 0.25 - 0.35 * stagger,
        1.54,
        dead
      ),
      0.128 * step + attack * 0.25 * strikeSide + 0.052 * twitch,
      0.03 * breath + dead * 0.26 + drag * 0.159 + stagger * 0.146
    )
    for (const id of parts) {
      const joint = this.joints[id]
      if (joint.parent !== this.spine) continue
      const s = id.startsWith('left') ? 1 : -1
      const bend = this.bends.get(id)
      if (id.endsWith('Leg')) {
        const lift = Math.max(0, Math.cos(stride) * s) * pace * alive
        joint.rotation.x = 0.41 * s * step - 0.27 * lift - 0.108 - 0.2 * hunch + 0.35 * crawl
        bend!.rotation.x = 0.53 * lift + 0.22 * brace + 0.1 * crawl
      }
      if (id.endsWith('Arm')) {
        const strike = (s === strikeSide ? 1 : 0.29) * attack
        joint.rotation.set(
          -0.28 * s * step - 0.64 * strike - 0.48 * crawl - 0.19 * drag * s + 0.063 * breath,
          -s * 0.25 * strike + 0.08 * step,
          s * (0.081 * breath + 0.25 * brace - 0.21 * hunch + 0.095 * twitch - 0.19 * reach) + dead * s * 0.39
        )
        bend!.rotation.set(
          -0.51 * strike - 0.15 * s * Math.cos(stride) * pace - 0.22 * drag * s + 0.21 * stagger,
          -0.18 * s * reach,
          0.07 * s * breath + 0.09 * step
        )
      }
      if (id === 'head') {
        joint.rotation.set(
          -0.106 - 0.99 * crawl + 0.08 * breath - 0.16 * hunch + 0.34 * stagger - 0.1 * reach,
          0.09 * Math.sin(2.37 * t) * alive - 0.14 * step + 0.21 * twitch,
          0.12 + 0.11 * brace - 0.19 * stagger + 0.14 * twitch
        )
      }
    }
  }
}
