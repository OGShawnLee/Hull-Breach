import * as T from 'three'
import { sectorLabel, type Ship } from '../../world/LevelTypes'
import { canvasMap, glow, group, shipMark } from '../Materials'
import { columns, type Inventory, type ItemType } from '../../game/Inventory'

type Ink = CanvasRenderingContext2D
const width = 1080
const height = 886
const cyan = '#bce5e2'
const white = '#e2ebed'
const muted = '#b2c4cc'
const edge = '#adbec68c'
const glass = '#18222d66'
const grid = { x: 272, y: 158, stepX: 133, stepY: 143, w: 126, h: 136 }
const cellX = (i: number) => grid.x + (i % columns) * grid.stepX + grid.w / 2
const cellY = (i: number) => grid.y + Math.floor(i / columns) * grid.stepY + grid.h / 2
const descriptions: Record<ItemType, [string, string]> = {
  plasma_ammo: ['Plasma Energy', 'Reload the Plasma Cutter from your reserves.'],
  med_pack: ['Med Pack', 'Restore 35% RIG integrity.'],
  stasis_pack: ['Stasis Pack', 'Restore one Stasis cell.'],
}

function tile(
  c: Ink,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string | CanvasGradient,
  stroke = '',
  cut = 9
) {
  c.beginPath()
  c.moveTo(x + cut, y)
  c.lineTo(x + w, y)
  c.lineTo(x + w, y + h - cut)
  c.lineTo(x + w - cut, y + h)
  c.lineTo(x, y + h)
  c.lineTo(x, y + cut)
  c.closePath()
  c.fillStyle = fill
  c.fill()
  if (stroke) {
    c.strokeStyle = stroke
    c.stroke()
  }
}

function text(
  c: Ink,
  value: string,
  x: number,
  y: number,
  size: number,
  color = white,
  align: CanvasTextAlign = 'left',
  weight = 600
) {
  c.fillStyle = color
  c.textAlign = align
  c.font = weight + ' ' + size + 'px "Segoe UI", Arial, sans-serif'
  c.fillText(value, x, y)
}

function bar(c: Ink, x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}

function gradient(c: Ink, y: number, h: number, a: string, b: string) {
  const g = c.createLinearGradient(0, y, 0, y + h)
  g.addColorStop(0, a)
  g.addColorStop(1, b)
  return g
}

// Project the same silhouettes as the cases, cartridges and battery on the deck.
function icon(c: Ink, kind: ItemType | 'cutter', x: number, y: number) {
  c.save()
  c.translate(x, y)
  c.lineWidth = 1.65
  const steel = gradient(c, -27, 55, '#bac9c9', '#58696e')
  const dark = '#253138'
  const shape = (d: string, fill: string, stroke: string) => outline(c, new Path2D(d), fill, stroke)
  if (kind === 'plasma_ammo') {
    c.rotate(0.32)
    for (const dx of [-21, 0, 21]) {
      c.save()
      c.translate(dx, 0)
      shape('M-8 -14L-7 -26 -2 -35H2L7 -26 8 -14Z', '#866d60', '#dbcec1')
      const brass = c.createLinearGradient(-9, 0, 9, 0)
      brass.addColorStop(0, '#6f5d55')
      brass.addColorStop(0.36, '#d7c5b1')
      brass.addColorStop(1, '#7e6959')
      tile(c, -9, -14, 18, 40, brass, '#d6bca9', 2)
      bar(c, -5, -25, 3, 45, '#f2eee665')
      bar(c, -9, -9, 18, 6, '#e0d4c7')
      bar(c, -10, 19, 20, 4, '#e7daca')
      c.restore()
    }
    tile(c, -34, 25, 68, 10, dark, '#bdc5c1', 2)
    bar(c, -21, 27, 42, 4, muted)
  } else if (kind === 'med_pack') {
    c.rotate(-0.17)
    tile(c, -18, -35, 36, 17, dark, '#c6d4d0', 4)
    tile(c, -39, -15, 78, 53, dark, muted, 8)
    tile(c, -39, -21, 78, 53, steel, white, 8)
    bar(c, -37, 1, 74, 3, dark)
    for (const dx of [-30, 22]) {
      bar(c, dx, -20, 8, 51, dark)
      bar(c, dx, 0, 8, 6, muted)
    }
    tile(c, -18, -13, 36, 36, '#354f50', '#b6d6ca', 5)
    bar(c, -12, 1, 24, 8, '#b4edd7')
    bar(c, -4, -7, 8, 24, '#b4edd7')
  } else if (kind === 'stasis_pack') {
    c.rotate(0.22)
    for (const dx of [-15, 7]) bar(c, dx, -39, 8, 13, '#d0beac')
    tile(c, -24, -30, 48, 65, dark, cyan, 7)
    for (const dy of [-28, 24]) tile(c, -26, dy, 52, 11, steel, white, 3)
    for (const dy of [-14, 0, 14]) bar(c, -17, dy, 34, 8, '#9dd2dc')
    bar(c, 6, -15, 5, 37, '#ffffff66')
  } else {
    c.rotate(-0.12)
    shape('M-32 -11H15L23 -6V9H-6L-11 24H-24L-20 7H-32Z', dark, muted)
    tile(c, -28, -14, 38, 17, '#987565', '#d4baab', 3)
    bar(c, -25, 5, 18, 3, cyan)
    bar(c, 9, -6, 5, 12, white)
    tile(c, 21, -22, 10, 44, dark, white, 3)
    for (const dy of [-20, 13]) bar(c, 25, dy, 11, 7, cyan)
  }
  c.restore()
}

function outline(c: Ink, path: Path2D, fill: string | CanvasGradient, stroke = edge) {
  c.fillStyle = fill
  c.fill(path)
  c.strokeStyle = stroke
  c.stroke(path)
}

// Short, stepped end caps give each projected section its own silhouette.
function strip(c: Ink, x: number, y: number, w: number, title: string, size = 25) {
  c.save()
  c.translate(x, y)
  const shape = new Path2D(`M0 9h8V0H${w - 8}v9h8v31h-8v6H8v-6H0Z`)
  outline(c, shape, gradient(c, 0, 46, '#63747fb8', '#344453b8'), '#c0d2d9aa')
  text(c, title, w / 2, 32, size, white, 'center', 500)
  c.restore()
}

function header(c: Ink) {
  c.save()
  c.strokeStyle = edge
  c.stroke(new Path2D('M132 158V130H947V158 M274 130V146 M796 130V146 M338 99V47H508 M572 47H742V99'))
  for (const x of [132, 274, 796, 947]) bar(c, x - 3, 127, 6, 6, muted)
  c.shadowColor = '#b8e5ee9c'
  c.shadowBlur = 13
  tile(c, 511, 15, 58, 58, '#637e89ac', cyan, 7)
  for (let i = 0; i < 4; i++) tile(c, 523 + (i % 2) * 20, 27 + Math.floor(i / 2) * 20, 14, 14, cyan, '', 2)
  text(c, 'INVENTORY', 540, 112, 38, white, 'center', 500)
  c.restore()
}

function equipment(c: Ink, inv: Inventory) {
  strip(c, 18, 158, 226, 'WEAPONS')
  for (const [i, weapon] of inv.weapons.entries()) {
    const x = 131 + Math.round(Math.sin((i * Math.PI) / 2)) * 64
    const y = 370 - Math.round(Math.cos((i * Math.PI) / 2)) * 100
    c.save()
    c.translate(x, y)
    const cell = new Path2D('M-54 0L-29 -54H29L54 0 29 54H-29Z')
    outline(c, cell, weapon ? '#51616f92' : glass, weapon ? muted : '#a0bac25e')
    if (weapon) icon(c, 'cutter', 0, -2)
    c.restore()
  }
  c.save()
  c.translate(131, 370)
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI / 2)
    c.fillStyle = i === 3 ? white : edge
    c.fill(new Path2D('M0 -26L-6 -13H6Z'))
  }
  c.restore()
  text(c, inv.weapons[0] ?? 'Empty', 131, 574, 24, white, 'center', 500)
  strip(c, 18, 606, 226, 'KEY ITEMS')
  for (const [i, key] of inv.keyItems.entries()) {
    const x = 19 + i * 116
    tile(c, x, 672, 108, 175, glass, edge, 13)
    if (key) text(c, key, x + 54, 769, 23, white, 'center')
    else {
      c.strokeStyle = edge
      c.stroke(new Path2D(`M${x + 39} 758h30`))
    }
  }
}

function suit(c: Ink, hp: number, energy: number, { deck, ship }: Ship, sector: number) {
  strip(c, 828, 158, 234, 'SUIT')
  bar(c, 836, 206, 218, 224, '#17212b96')
  text(c, 'RIG INTEGRITY', 945, 250, 22, muted, 'center', 500)
  const color = hp > 50 ? cyan : hp > 25 ? '#e4c19a' : '#e99484'
  text(c, hp + '%', 945, 301, 48, color, 'center', 500)
  for (let i = 0; i < 10; i++) {
    bar(c, 848 + i * 20, 318, 15, 17, '#535e68')
    bar(c, 848 + i * 20, 318, 15 * T.MathUtils.clamp(hp / 10 - i, 0, 1), 17, color)
  }
  text(c, 'STASIS CELLS', 848, 381, 19, muted, 'left', 500)
  text(c, Math.floor(energy) + ' / 2', 1042, 381, 23, white, 'right', 500)
  for (let i = 0; i < 2; i++) {
    const x = 847 + i * 103
    tile(c, x, 396, 94, 24, glass, edge, 3)
    bar(c, x + 4, 400, 86 * T.MathUtils.clamp(energy - i, 0, 1), 16, '#aed3de')
  }
  const location = 'DECK ' + deck + ' · ' + sectorLabel(sector)
  strip(c, 828, 465, 234, location, Math.min(21, Math.floor(300 / location.length)))
  bar(c, 836, 513, 218, 68, '#18232e94')
  c.save()
  c.translate(850, 533)
  c.scale(0.8, 0.8)
  c.fillStyle = muted
  c.fill(new Path2D(shipMark))
  c.restore()
  text(c, ship, 1044, 555, 19, white, 'right', 500)
}

function slot(c: Ink, inv: Inventory, index: number) {
  const item = inv.slots[index]
  const active = index === inv.cursor
  c.save()
  c.translate(cellX(index), cellY(index))
  const w = grid.w / 2,
    h = grid.h / 2
  const frame = new Path2D(`M${-w} -43L-52 -54V${-h}H50V-55L${w} -42V43L51 55V${h}H-51V55L${-w} 43Z`)
  if (active) {
    c.shadowColor = '#9cdedf9e'
    c.shadowBlur = 16
    c.lineWidth = 3
  }
  outline(
    c,
    frame,
    active ? gradient(c, -h, grid.h, '#7b989eb3', '#39535eaf') : item ? '#45566391' : glass,
    active ? cyan : item ? '#b2c4ccbb' : edge
  )
  if (active) {
    for (const side of [-1, 1]) {
      bar(c, side * w - 3, -16, 6, 32, white)
      bar(c, -13, side * h - 2, 26, 4, white)
    }
    c.shadowBlur = 0
  }
  if (item) {
    c.save()
    const scale = active ? 1.32 : 1.09
    c.translate(0, item.type === 'plasma_ammo' ? -9 : 0)
    c.scale(scale, scale)
    icon(c, item.type, 0, 0)
    c.restore()
    if (item.type === 'plasma_ammo') {
      tile(c, 2, 30, 50, 34, '#22303bcb', '', 3)
      text(c, String(item.count), 27, 56, 26, white, 'center')
    }
  }
  c.restore()
}

function draw(c: Ink, inv: Inventory, hp: number, energy: number, level: Ship) {
  c.clearRect(0, 0, width, height)
  c.lineWidth = 2
  header(c)
  equipment(c, inv)
  suit(c, hp, energy, level, inv.sector)
  for (let i = 0; i < inv.slots.length; i++) slot(c, inv, i)
  const item = inv.selected
  const [name, detail] = item
    ? descriptions[item.type]
    : ['Empty slot', 'Collect supplies to fill your cargo grid.']
  tile(c, 272, 606, 790, 58, gradient(c, 606, 58, '#566c79c4', '#3b4b5ac4'), muted, 9)
  c.strokeStyle = cyan
  c.stroke(new Path2D('M300 623h24v24h-24Z'))
  bar(c, 307, 630, 10, 10, cyan)
  text(c, name.toUpperCase(), 342, 645, 29, white, 'left', 500)
  const used = String(inv.slots.filter(Boolean).length).padStart(2, '0')
  text(c, used + ' / ' + inv.slots.length, 1030, 645, 24, white, 'right', 500)
  bar(c, 280, 666, 774, 111, '#101820b0')
  text(c, detail, 303, 731, 26, white, 'left', 400)
  tile(c, 272, 779, 790, 68, '#3a4b5bc4', edge, 9)
  for (const [x, label] of [
    [298, '[WASD] Navigate'],
    [533, '[Enter] Use'],
    [718, '[X] Drop'],
    [894, '[Tab] Exit'],
  ] as const)
    text(c, label, x, 822, 23, white, 'left', 500)
}

// Keep the scan lines in screen pixels. Animation never dirties the cargo texture.
function projectionMaterial(map: T.CanvasTexture) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    uniforms: { image: { value: map }, time: { value: 0 }, strength: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform sampler2D image;
      uniform float time, strength;
      varying vec2 vUv;
      void main() {
        vec4 ink = texture2D(image, vUv);
        float raster = .96 + .04 * sin(gl_FragCoord.y * 1.65);
        float sweep = 1. - smoothstep(.0, .09, abs(vUv.y - 1.1 + mod(time * .22, 1.2)));
        vec2 border = smoothstep(vec2(0.), vec2(.11), min(vUv,1.-vUv));
        float veil = border.x * border.y * .36 * (1. - ink.a);
        gl_FragColor = vec4(ink.rgb * (1. + .19 * sweep), (ink.a + veil) * strength * raster);
        #include <colorspace_fragment>
        gl_FragColor.rgb = mix(vec3(.033, .044, .055), gl_FragColor.rgb, ink.a / max(.001, ink.a + veil));
      }`,
  })
}

/** All vertices stay under the animated chest lens. Fit the viewing angle even beside a wall. */
export class InventoryHolo {
  private readonly root: T.Group
  private readonly map = canvasMap(width, height, () => {})
  private readonly panel = new T.Mesh(new T.PlaneGeometry(), projectionMaterial(this.map))
  private readonly tilt = new T.Quaternion().setFromEuler(new T.Euler(0.17, 0.385, 0.037, 'YXZ'))
  private readonly beam: T.Mesh<T.BufferGeometry, T.ShaderMaterial>
  private readonly spill: T.Sprite
  private readonly turn = new T.Quaternion()
  private readonly point = new T.Vector3()
  private cache = ''
  private progress = 0

  constructor(mount: T.Group, private readonly level: Ship) {
    this.root = group(mount)
    this.map.generateMipmaps = false
    this.map.minFilter = T.LinearFilter
    this.panel.renderOrder = 102
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(15), 3))
    geometry.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1])
    this.beam = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        uniforms: { strength: { value: 0 } },
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        side: T.DoubleSide,
        vertexShader: `
          varying vec3 ray;
          void main(){
            ray = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
          }`,
        fragmentShader: `
          varying vec3 ray;
          uniform float strength;
          void main(){
            float d = length(ray);
            vec3 dir = ray / max(.001, d);
            float bands = .52 + .2 * sin(dir.y * 35.) + .08 * sin(dir.y * 127.);
            float fade = 1. - smoothstep(.02, 1.15, d);
            gl_FragColor = vec4(.68, .87, .94, strength * bands * fade * fade);
          }`,
      })
    )
    this.beam.material.forceSinglePass = true
    this.beam.frustumCulled = false
    this.beam.renderOrder = 101
    this.spill = glow(this.root, 0xb4e5e7, 0.033, 0.025, -0.076, 0.55, 0.28, 0.8)
    // The panel stays readable when the camera clips the suit. Light shafts need a visible source.
    this.spill.layers.mask = this.beam.layers.mask = mount.layers.mask
    this.root.add(this.beam, this.panel)
    this.reset()
  }

  reset() {
    this.root.visible = false
    this.progress = 0
    this.cache = ''
  }

  advance(dt: number, open: boolean, interrupt: boolean) {
    this.progress = interrupt ? 0 : T.MathUtils.clamp(this.progress + ((open ? 1 : -1) * dt) / 0.15, 0, 1)
    this.root.visible = this.progress > 0
    return T.MathUtils.smoothstep(this.progress, 0, 1)
  }

  update(cam: T.PerspectiveCamera, amount: number, inv: Inventory, hp: number, energy: number, time: number) {
    if (!this.root.visible) return
    const state = [inv.revision, inv.cursor, hp, Math.floor(energy * 86)].join('/')
    if (this.cache !== state) {
      draw(this.map.image.getContext('2d')!, inv, hp, energy, this.level)
      this.map.needsUpdate = true
      this.cache = state
    }
    const panel = this.panel
    // Project ahead of the chest. Limit the footprint when cover shortens the camera boom.
    const p = this.point.set(0.42, 0.25, -1.02).multiplyScalar(0.55 + 0.45 * amount)
    cam.worldToLocal(this.root.localToWorld(p))
    const depth = Math.max(0.8, -p.z)
    const span = 2 * depth * Math.tan((cam.fov * Math.PI) / 360)
    const w = span * cam.aspect
    p.set(
      T.MathUtils.clamp(p.x, 0.062 * w, 0.098 * w),
      T.MathUtils.clamp(p.y, -span * 0.02, span * 0.02),
      -depth
    )
    panel.position.copy(this.root.worldToLocal(cam.localToWorld(p)))
    panel.quaternion.copy(this.root.getWorldQuaternion(this.turn).invert()).multiply(cam.quaternion)
    panel.quaternion.slerp(this.tilt, amount)
    const h = Math.min(1.79, 0.84 * span, (0.59 * w * height) / width)
    panel.scale.set(((h * width) / height) * (0.52 + 0.48 * amount), h * amount, 1)
    panel.material.uniforms.strength!.value = amount
    panel.material.uniforms.time!.value = time
    panel.updateMatrix()
    this.beam.material.uniforms.strength!.value = 0.19 * amount
    this.spill.material.opacity = 0.82 * amount
    const vertices = this.beam.geometry.getAttribute('position')
    for (let i = 0; i < 4; i++) {
      const v = this.point
        .set(i === 0 || i === 3 ? -0.5 : 0.5, i < 2 ? -0.5 : 0.5, 0)
        .applyMatrix4(panel.matrix)
      vertices.setXYZ(i + 1, v.x, v.y, v.z)
    }
    vertices.needsUpdate = true
    // The helmet tracks exactly the same centre the canvas uses, including during the fold.
    return panel.localToWorld(
      this.point.set(cellX(inv.cursor) / width - 0.5, 0.5 - cellY(inv.cursor) / height, 0)
    )
  }
}
