import * as T from 'three'
import { canvasMap, haze, link, randomSource } from '../Materials'
import { garden } from '../../world/RoomTemplates'

const V = T.Vector3
const tau = 2 * Math.PI
const bark = 0x2c2028

/** An irregular faceted heart with sprays of folded petals along its silhouette.
 * All sprays share the instance transform and the parent blossom's tint. */
function floret(random: () => number) {
  const core = new T.IcosahedronGeometry(0.84)
  const vertices: number[] = [],
    colors: number[] = []
  const face = (a: T.Vector3, b: T.Vector3, c: T.Vector3, value: number) => {
    for (const p of [a, b, c]) {
      vertices.push(p.x, p.y, p.z)
      const shade = value * (0.92 + 0.38 * p.y)
      colors.push(shade, shade, shade)
    }
  }
  const pos = core.getAttribute('position')
  const read = (i: number) => new V().fromBufferAttribute(pos, i)
  for (let i = 0; i < pos.count; i += 3) face(read(i), read(i + 1), read(i + 2), 0.36 + random() * 0.31)
  core.dispose()
  for (let i = 0; i < 88; i++) {
    const direction = new V().setFromSphericalCoords(1, Math.acos(2 * random() - 1), i * 2.4)
    const tip = direction.clone().multiplyScalar(0.8 + random() * 0.43)
    const root = direction.clone().multiplyScalar(0.58)
    const right = new V(direction.z, 0, -direction.x).normalize().applyAxisAngle(direction, random() * tau)
    const up = new V().crossVectors(right, direction)
    const edge = tip.clone().lerp(root, 0.35).addScaledVector(up, 0.14)
    const tint = 0.45 + random() ** 2 * 1.45
    face(root, tip, edge.clone().addScaledVector(right, 0.19), tint)
    face(root, edge.addScaledVector(right, -0.16), tip, tint * 0.69)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return geo
}

export function blossom(g: T.Group) {
  const random = randomSource(716)
  const radial = (a: number, r: number, y: number) => new V(Math.sin(a) * r, y, Math.cos(a) * r)
  const palette = [0x7f1738, 0xd94270, 0xf07aa0, 0xffd0e0].map((hex) => new T.Color(hex))
  const mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const crown = new T.InstancedMesh(floret(random), mat, 30 * 13)
  crown.userData.dynamic = true
  g.add(crown)
  const pin = new T.Object3D()
  const pollen: number[] = [],
    tint: number[] = []
  const sparkle = randomSource(753)
  const trunk = [
    new V(0, -3, 0),
    new V(-0.21, -1.82, 0.1),
    new V(0.16, -0.52, -0.18),
    new V(-0.29, 0.95, 0.02),
    new V(0.07, 2.16, 0.3),
    new V(-0.48, 3.71, -0.22),
  ]
  for (let i = 1; i < trunk.length; i++) link(g, bark, trunk[i - 1]!, trunk[i]!, 0.72 - i * 0.11, 0.78)
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    const foot = radial(a, 1.37, -2.99)
    const elbow = radial(a + 0.27, 0.7, -2.62)
    link(g, bark, elbow, foot, 0.22, 0.22)
    link(g, 0x432932, trunk[1]!, elbow, 0.23, 0.86)
    link(g, 0x764849, elbow, trunk[2]!.clone().add(radial(a + 0.55, 0.29, 0)), 0.14, 0.45)
  }
  // Phyllotaxis breaks the symmetry of successive branch whorls.
  for (let i = 0; i < 30; i++) {
    const a = i * 2.39996
    const f = i / 29,
      r = 3.55 * Math.sqrt(1 - f ** 2) * (0.68 + random() * 0.39)
    const y = 0.42 + 4.27 * f + 0.8 * (random() - 0.5)
    const start = trunk[1 + Math.floor(f * 3.66)]!
    const end = radial(a, r, y)
    const fork = radial(a - 0.36, r * 0.46, start.y * 0.54 + y * 0.46 + 0.28)
    const wrist = radial(a + 0.12, r * 0.86, y - 0.6)
    const elbow = start
      .clone()
      .lerp(fork, 0.52)
      .add(radial(a + 1.6, 0.22, 0.17))
    link(g, bark, start, elbow, 0.17 - f * 0.063, 0.86)
    link(g, bark, elbow, fork, 0.145 - f * 0.052, 0.76)
    link(g, 0x33232c, fork, wrist, 0.11 - f * 0.04, 0.61)
    link(g, bark, wrist, end, 0.071, 0.29)
    for (let j = 0; j < 13; j++) {
      const angle = a + j * 2.4
      const offset = j < 2 ? 0.22 : 0.42 + random() * 0.72
      pin.position.copy(end).add(radial(angle, offset, (random() - 0.53) * 0.96))
      if (j % 3 === 0) link(g, 0x70343c, wrist, pin.position, 0.042, 0.18)
      const size = j < 2 ? 0.85 : 0.24 + random() * 0.41
      pin.scale.set(size * 1.09, size * (0.6 + random() * 0.4), size)
      pin.rotation.set(random() - 0.5, random() * tau, random() - 0.5)
      pin.updateMatrix()
      const sky =
        pin.position.y / 5 + random() * 0.53 + 0.09 * (pin.position.x + pin.position.z) - (j < 2 ? 0.37 : 0)
      const shade = sky < 0.39 ? 0 : sky < 0.85 ? 1 : sky < 1.26 ? 2 : 3
      crown.setMatrixAt(i * 13 + j, pin.matrix)
      crown.setColorAt(i * 13 + j, palette[shade]!)
      // Catch the skylight on small outer buds, without adding more branch geometry.
      for (let k = 0; k < 9; k++) {
        const bud = new V().setFromSphericalCoords(
          0.99 + sparkle() * 0.29,
          Math.acos(2 * sparkle() - 1),
          k * 2.4
        )
        const intensity = (0.1 + sparkle() ** 2) * (0.56 + 0.41 * bud.y)
        bud.applyMatrix4(pin.matrix).toArray(pollen, pollen.length)
        tint.push(intensity, intensity * (0.16 + 0.17 * shade), intensity * (0.38 + 0.12 * shade))
      }
    }
  }
  crown.computeBoundingSphere()
  const buds = new T.BufferGeometry()
  buds.setAttribute('position', new T.Float32BufferAttribute(pollen, 3))
  buds.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  g.add(
    new T.Points(
      buds,
      new T.PointsMaterial({
        size: 0.162,
        map: haze,
        vertexColors: true,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      })
    )
  )
  return mat
}

export function fallingPetals(parent: T.Group) {
  const geo = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(230 * 3), 3)
  geo.setAttribute('position', positions)
  const map = canvasMap(32, 32, (c) => {
    c.fillStyle = '#fff'
    c.shadowBlur = 7
    c.shadowColor = '#ffa2bd'
    c.beginPath()
    c.ellipse(16, 16, 9, 4, -0.77, 0, tau)
    c.fill()
  })
  const points = new T.Points(
    geo,
    new T.PointsMaterial({
      size: 0.099,
      map,
      color: 0xff90af,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    })
  )
  points.frustumCulled = false
  parent.add(points)
  return (t: number) => {
    for (let i = 0; i < positions.count; i++) {
      const f = (i * 0.618 + t * (0.047 + 0.019 * Math.sin(i))) % 1
      const a = i * 2.4 + f * 2.1 + Math.sin(t * 1.2 + i) * 0.085
      const r = 2.9 + 1.33 * Math.cos(i * 83) + 0.35 * Math.sin(i + t * 0.82)
      positions.setXYZ(
        i,
        Math.sin(a) * r,
        garden.floor + 0.02 + (1 - f) * (7.1 + 1.7 * Math.cos(i)),
        Math.cos(a) * r
      )
    }
    positions.needsUpdate = true
  }
}
