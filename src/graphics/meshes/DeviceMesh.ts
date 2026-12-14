import * as T from 'three'
import {
  amber,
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
  plate,
  rubber,
  trim,
} from '../Materials'
import { stencil } from './Bulkhead'
import type { Device } from '../../world/LevelTypes'

/** Screen and the latched relay stay on their own transform, outside rigid bay batches. */
export function terminal(
  root: T.Group,
  link: Extract<Device, { kind: 'console' }>['link'],
  botanical = false
) {
  const name = { exit: 'RELEASE EXIT', side: 'OPEN LOCKER', power: 'RIM LIGHTS' }[link]
  box(root, iron, 0, 0.56, 0, 0.33, 1.12, 0.26)
  plate(root, rubber, 0, 1.43, 0, 1.13, 0.88, 0.21)
  if (botanical) {
    for (const s of [-1, 1]) box(root, trim, s * 0.54, 1.42, 0, 0.045, 0.55, 0.27)
    plate(root, iron, 0, 0.08, 0, 0.74, 0.46, 0.15).rotation.x = -Math.PI / 2
    batch(root)
    const screen = (online: boolean) => {
      const map = canvasMap(512, 352, (c) => {
        c.fillStyle = online ? '#10342e' : '#112931'
        c.fillRect(0, 0, 512, 352)
        c.textAlign = 'center'
        c.fillStyle = online ? '#a3ffbb' : '#ffb27a'
        c.fillRect(35, 22, 442, 5)
        c.font = 'bold 39px Bahnschrift, sans-serif'
        c.fillText('O2 ARBORETUM', 256, 83)
        c.font = 'bold 87px Bahnschrift, sans-serif'
        c.fillText(online ? 'ONLINE' : '[ E ]', 256, 210)
        c.fillStyle = '#cef6ff'
        c.font = 'bold 45px Bahnschrift, sans-serif'
        c.fillText('GROWTH LIGHTS', 256, 309)
      })
      return panel(root, new T.MeshBasicMaterial({ map }), 0, 1.43, 0.122, 1.02, 0.705)
    }
    const prompt = screen(false),
      done = screen(true)
    done.visible = false
    glow(root, cyan, 0, 1.43, 0.19, 2, 1.4, 0.26)
    return () => {
      prompt.visible = false
      done.visible = true
    }
  }
  plate(root, light(0x154044), 0, 1.43, 0.116, 1.02, 0.73, 0.021)
  const status = new T.MeshBasicMaterial({ color: cyan })
  box(root, status, 0, 1.76, 0.15, 0.85, 0.022, 0.02)
  for (const s of [-1, 1]) box(root, trim, s * 0.54, 1.42, 0, 0.045, 0.55, 0.27)
  const prompt = group(root)
  panel(prompt, stencil('[ E ]', '#b2fff4', 2.45), 0, 1.52, 0.147, 0.58, 0.255)
  panel(prompt, stencil(name, '#dafffb', 6), 0, 1.265, 0.15, 0.92, 0.157)
  const done = panel(root, stencil('ONLINE', '#b2ffcf', 4), 0, 1.43, 0.15, 0.78, 0.22)
  done.visible = false
  glow(root, cyan, 0, 1.43, 0.19, 2, 1.4, 0.31)
  return () => {
    prompt.visible = false
    done.visible = true
    status.color.setHex(0x84eda3)
  }
}

export function relay(root: T.Group) {
  const yellow = light(0xffca38)
  plate(root, iron, 0, 1.62, 0, 1.11, 1.34, 0.22)
  const fuse = group(root, 0, 1.62, 0.16)
  plate(fuse, yellow, 0, 0, 0, 0.86, 1.09, 0.19)
  plate(fuse, rubber, 0, 0, 0.11, 0.59, 0.79, 0.03)
  for (const s of [-1, 1]) {
    box(fuse, yellow, s * 0.19, 0, 0.15, 0.038, 0.51, 0.055)
    box(fuse, trim, 0, s * 0.26, 0.14, 0.41, 0.086, 0.08)
  }
  box(fuse, light(0xffef92), 0, 0, 0.16, 0.115, 0.43, 0.09)
  glow(fuse, 0xffb729, 0, 0, 0.23, 2.68, 2.75, 0.54)
  panel(root, stencil('FUSE  07', '#ffdc7a', 4.1), 0, 2.39, 0.14, 1, 0.226)
  return fuse
}

export function sideHatch(root: T.Group) {
  const leaf = group(root)
  plate(leaf, 0x526261, 0, 1.36, 0, 2.17, 2.55, 0.19)
  box(leaf, rubber, 0, 1.32, 0.09, 2.29, 0.4, 0.06)
  for (const s of [-1, 1]) {
    box(leaf, iron, s * 0.8, 1.35, 0.12, 0.15, 2.3, 0.1)
    box(leaf, bronze, s * 0.29, 1.34, 0.16, 0.42, 0.075, 0.06).rotation.z = s * 0.52
  }
  const strip = new T.MeshBasicMaterial({ color: amber })
  for (const s of [-1, 1]) box(root, strip, 1.19 * s, 1.67, 0.18, 0.057, 1.97, 0.065)
  return { leaf, strip }
}

export function arcGate(root: T.Group) {
  const hot = new T.MeshBasicMaterial({ color: 0xff8844 })
  for (const s of [-1, 1]) {
    box(root, rubber, s * 1.56, 1.61, 0, 0.31, 3.42, 0.63)
    for (let j = 0; j < 7; j++) {
      box(root, iron, s * 1.56, j * 0.43 + 0.32, 0, 0.44, 0.31, 0.68)
      box(root, hot, s * 1.56, j * 0.43 + 0.32, 0.36, 0.26, 0.052, 0.04)
    }
  }
  box(root, rubber, 0, 3.2, 0, 3.56, 0.65, 0.61)
  panel(root, stencil('ARC    /    STASIS', '#f4dab8', 7), 0, 3.23, 0.318, 2.27, 0.37)
  const halo = glow(root, amber, 0, 1.6, 0, 4.35, 4.7, 0.48)
  const bars = group(root)
  const ribbons = new T.BufferGeometry()
  const segments = 22,
    rows = 4
  const coords = new T.BufferAttribute(new Float32Array(rows * (segments + 1) * 6), 3)
  const indices: number[] = []
  for (let r = 0; r < rows; r++)
    for (let i = 0; i < segments; i++) {
      const v = 2 * (r * (segments + 1) + i)
      indices.push(v, v + 2, v + 1, v + 1, v + 2, v + 3)
    }
  ribbons.setIndex(indices)
  ribbons.setAttribute('position', coords)
  const arc = new T.Mesh(ribbons, hot)
  arc.frustumCulled = false
  hot.side = T.DoubleSide
  bars.add(arc)
  const dust = new T.BufferGeometry()
  const sparks = new T.BufferAttribute(new Float32Array(48 * 3), 3)
  dust.setAttribute('position', sparks)
  const motes = new T.Points(dust, new T.PointsMaterial({ size: 0.045, color: cyan }))
  motes.frustumCulled = false
  root.add(motes)
  return (phase: number, slowed: boolean) => {
    hot.color.setHex(slowed ? cyan : 0xffad53)
    halo.material.color.copy(hot.color)
    bars.position.y = slowed ? 2.56 : 0
    bars.scale.y = slowed ? 0.13 : 1
    for (let r = 0; r < rows; r++)
      for (let i = 0; i <= segments; i++) {
        const k = (r * (segments + 1) + i) * 2
        const x = (i / segments - 0.5) * 2.91
        const h =
          0.45 +
          r * 0.65 +
          Math.sin(phase * 12 + r * 1.9) * 0.19 +
          Math.sin(i * 13.8 + phase * 42 + r) * 0.12 +
          Math.sin(i * 4.2 - phase * 62) * 0.073
        coords.setXYZ(k, x, h, 0.01)
        coords.setXYZ(k + 1, x, h + (slowed ? 0.102 : 0.038), 0.01)
      }
    coords.needsUpdate = true
    motes.visible = slowed
    if (slowed) {
      for (let i = 0; i < sparks.count; i++)
        sparks.setXYZ(
          i,
          i % 2 ? 1.3 + Math.cos(i + phase) * 0.26 : -1.3 + Math.sin(i + phase) * 0.26,
          (phase * 1.4 + i * 0.371) % 3,
          0.52 * Math.sin(i * 11 + phase * 2)
        )
      sparks.needsUpdate = true
    }
  }
}
