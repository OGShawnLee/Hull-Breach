import * as T from 'three'
import type { PickupKind, Supply } from '../../world/LevelTypes'
import {
  shared,
  alloy,
  batch,
  box,
  bronze,
  group,
  haze,
  iron,
  light,
  panel,
  plate,
  rod,
  rubber,
  stain,
  supplyColors,
  trim,
} from '../Materials'

const graphite = 0x313737
const olive = 0x455144
const latchGreen = 0xb7ef85
const block = new T.BoxGeometry()
const spill = new T.MeshBasicMaterial({
  map: haze,
  color: latchGreen,
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  opacity: 0.68,
})

shared(spill)
shared(block)

type Block = [x: number, y: number, z: number, w: number, h: number, d: number, color: number]

// Straps and corner guards share draw calls within one case. The entire case can disappear independently.
function fittings(parent: T.Group, parts: Block[], material: T.Material) {
  const mesh = new T.InstancedMesh(block, material, parts.length)
  const matrix = new T.Matrix4()
  const tint = new T.Color()
  parts.forEach(([x, y, z, w, h, d, color], i) => {
    mesh.setMatrixAt(i, matrix.makeScale(w, h, d).setPosition(x, y, z))
    mesh.setColorAt(i, tint.setHex(color))
  })
  parent.add(mesh)
}

export function supplyCase(parent: T.Group, data: Supply, compact = false) {
  const {
    center: [x, z],
    size: [w, h, d],
  } = data
  const root = group(parent, x, 0, z)
  // Combat raycasts this box directly. It matches the full collision footprint including the lid.
  const target = box(root, rubber, 0, h / 2, 0, w, h, d)
  target.visible = false
  const shell = group(root)
  shell.scale.set(w, h, d)
  plate(shell, rubber, 0, 0.39, 0, 0.89, 0.87, 0.76, 0.1).rotation.x = -Math.PI / 2
  plate(shell, olive, 0, 0.803, 0, 0.922, 0.909, 0.142, 0.12).rotation.x = -Math.PI / 2

  const metal: Block[] = [
    [0, 0.89, 0, 0.102, 0.047, 0.98, iron],
    [0, 0.89, 0, 0.98, 0.047, 0.108, iron],
  ]
  const lamps: Block[] = []
  for (const s of [-1, 1]) {
    metal.push(
      [0, 0.428, s * 0.472, 0.83, 0.53, 0.028, olive],
      [0, 0.477, s * 0.487, 0.105, 0.859, 0.026, iron],
      [0, 0.65, s * 0.49, 0.164, 0.195, 0.023, rubber],
      [s * 0.481, 0.456, 0, 0.036, 0.85, 0.119, iron],
      [0, 0.095, s * 0.476, 0.83, 0.094, 0.042, iron]
    )
    lamps.push([0, 0.69, s * 0.505, 0.089, 0.025, 0.008, latchGreen])
    for (const t of [-1, 1]) {
      metal.push(
        [t * 0.397, 0.422, s * 0.428, 0.081, 0.827, 0.128, 0x586153],
        [t * 0.225, 0.871, s * 0.249, 0.287, 0.044, 0.326, 0x303b33],
        [t * 0.238, 0.46, s * 0.49, 0.19, 0.146, 0.016, rubber],
        [t * 0.238, 0.503, s * 0.499, 0.147, 0.028, 0.009, iron]
      )
      for (const offset of [0.222, 0.256])
        lamps.push([t * 0.304, 0.899, s * offset, 0.056, 0.013, 0.015, 0x94c76c])
    }
  }
  if (compact) {
    for (const [x, y, z, w, h, d, color] of metal) box(shell, color, x, y, z, w, h, d)
    for (const [x, y, z, w, h, d, color] of lamps) box(shell, light(color), x, y, z, w, h, d)
  } else {
    fittings(shell, metal, alloy(0xffffff))
    fittings(shell, lamps, light(0xffffff))
  }

  // A recessed luminous catch on the horizontal lid is the only salvage cue.
  rod(root, iron, 0, h - 0.043, 0, 0.158, 0.059, 12, 0.9)
  rod(root, rubber, 0, h - 0.016, 0, 0.114, 0.019, 16)
  rod(root, light(latchGreen), 0, h - 0.006, 0, 0.087, 0.011, 16)
  rod(root, 0x47634c, 0, h, 0, 0.058, 0.008, 16)
  rod(root, light(0xe0ffb1), 0, h + 0.005, 0, 0.04, 0.006, 16)
  panel(root, spill, 0, h + 0.011, 0, 0.71, 0.71).rotation.x = -Math.PI / 2
  stain(root, 0, 0, 0, w * 2.15, d * 2.28)
  if (compact) {
    target.userData.dynamic = true
    batch(root)
  }
  return { root, target, data }
}

function plasmaRack(root: T.Group) {
  // Six brass plasma capsules in a rubber carrier.
  box(root, rubber, 0, 0.041, 0, 0.375, 0.082, 0.247)
  for (const s of [-1, 1]) {
    for (const x of [-0.118, 0, 0.118]) {
      const z = s * 0.058
      rod(root, 0xbd8648, x, 0.142, z, 0.051, 0.179, 10)
      rod(root, light(supplyColors.plasma), x, 0.191, z, 0.052, 0.03, 10)
      rod(root, bronze, x, 0.257, z, 0.047, 0.064, 10, 0.59)
      rod(root, 0xeaaf64, x, 0.295, z, 0.028, 0.016, 10, 0.54)
    }
    box(root, iron, 0, 0.11, s * 0.124, 0.37, 0.052, 0.018)
    box(root, iron, s * 0.18, 0.11, 0, 0.02, 0.052, 0.248)
  }
}

function medKit(root: T.Group) {
  const white = 0xd9d4bd
  const mark = light(supplyColors.med)
  plate(root, white, 0, 0.101, 0, 0.436, 0.27, 0.193, 0.09).rotation.x = -Math.PI / 2
  box(root, rubber, 0, 0.137, 0, 0.442, 0.018, 0.288)
  for (const s of [-1, 1]) {
    box(root, graphite, s * 0.149, 0.101, 0, 0.038, 0.202, 0.298)
    box(root, trim, s * 0.149, 0.122, 0.15, 0.047, 0.067, 0.014)
    box(root, iron, s * 0.079, 0.223, -0.093, 0.022, 0.066, 0.037)
    box(root, mark, 0, 0.098, s * 0.147, 0.123, 0.037, 0.009)
    box(root, mark, 0, 0.098, s * 0.147, 0.037, 0.122, 0.009)
  }
  box(root, rubber, 0, 0.254, -0.093, 0.18, 0.026, 0.039)
  box(root, 0x245646, 0, 0.2, 0.025, 0.181, 0.009, 0.174)
  box(root, mark, 0, 0.207, 0.025, 0.132, 0.009, 0.041)
  box(root, mark, 0, 0.207, 0.025, 0.041, 0.009, 0.13)
}

function stasisCell(root: T.Group) {
  rod(root, rubber, 0, 0.04, 0, 0.145, 0.08, 10)
  rod(root, 0x204044, 0, 0.179, 0, 0.112, 0.25, 12)
  for (const y of [0.119, 0.169, 0.219]) rod(root, light(supplyColors.stasis), 0, y, 0, 0.114, 0.035, 12)
  for (const y of [0.075, 0.266]) rod(root, trim, 0, y, 0, 0.138, 0.037, 10)
  for (let i = 0; i < 4; i++) {
    const brace = group(root)
    brace.rotation.y = ((i + 0.5) * Math.PI) / 2
    box(brace, iron, 0, 0.17, 0.12, 0.049, 0.19, 0.027)
  }
  rod(root, graphite, 0, 0.299, 0, 0.13, 0.039, 10, 0.78)
  for (const s of [-1, 1]) {
    rod(root, rubber, s * 0.048, 0.322, 0, 0.034, 0.021)
    rod(root, 0xd39d59, s * 0.048, 0.344, 0, 0.023, 0.031)
  }
}

export function pickup(scene: T.Scene, kind: PickupKind) {
  const root = group(scene)
  const model = group(root)
  if (kind === 'plasma') plasmaRack(model)
  else if (kind === 'med') medKit(model)
  else stasisCell(model)
  batch(model)
  stain(root, 0, 0, 0, 0.84, 0.62)
  root.visible = false
  return { kind, root, age: 0, count: 1, manualOnly: false, denied: false }
}
