import * as T from 'three'
import {
  batch,
  box,
  bronze,
  canvasMap,
  cyan,
  group,
  iron,
  light,
  panel,
  plate,
  rod,
  rubber,
  trim,
} from '../Materials'

export class CutterMesh {
  readonly root = new T.Group()
  readonly barrel = group(this.root, 0, 0, -0.303)
  readonly muzzle = group(this.barrel, 0, 0, -0.162)
  private readonly display = canvasMap(192, 96, () => {})
  private last = ''

  constructor() {
    const casing = group(this.root)
    plate(casing, rubber, 0, -0.114, 0.051, 0.091, 0.237, 0.122)
    plate(casing, iron, 0, 0, -0.067, 0.17, 0.169, 0.389)
    plate(casing, 0x955c43, 0, 0.057, -0.093, 0.185, 0.094, 0.294)
    for (const s of [-1, 1]) {
      box(casing, rubber, s * 0.089, -0.039, -0.072, 0.019, 0.051, 0.228)
      box(casing, light(cyan), s * 0.101, -0.039, -0.102, 0.008, 0.015, 0.089)
    }
    rod(casing, rubber, 0, 0, -0.248, 0.117, 0.098, 10).rotation.x = Math.PI / 2
    plate(casing, rubber, 0.105, 0.07, 0.134, 0.246, 0.137, 0.044)
    batch(casing)
    const counter = panel(
      this.root,
      new T.MeshBasicMaterial({ map: this.display }),
      0.105,
      0.07,
      0.168,
      0.231,
      0.12
    )
    counter.rotation.x = -0.24
    plate(this.barrel, trim, 0, 0, 0, 0.432, 0.104, 0.098)
    box(this.barrel, rubber, 0, 0, -0.075, 0.393, 0.061, 0.081)
    for (const s of [-1, 1]) {
      plate(this.barrel, bronze, s * 0.189, 0, -0.054, 0.082, 0.137, 0.215)
      box(this.barrel, rubber, s * 0.19, 0, -0.09, 0.091, 0.084, 0.047)
      box(this.barrel, light(cyan), s * 0.157, 0.062, -0.082, 0.034, 0.017, 0.115)
    }
    batch(this.barrel)
  }

  ammo(value: number, reserve: number, reloading: boolean) {
    const text = reloading ? '– –' : String(value).padStart(2, '0')
    const display = text + '/' + reserve
    if (display === this.last) return
    this.last = display
    const c = this.display.image.getContext('2d')!
    c.fillStyle = '#061313'
    c.fillRect(0, 0, 192, 96)
    c.fillStyle = value < 3 ? '#e0805e' : '#a3e9da'
    c.font = 'bold 85px Consolas, monospace'
    c.textAlign = 'center'
    c.fillText(text, 56, 76, 99)
    c.fillStyle = reserve ? '#83c4bd' : '#dc8655'
    c.fillRect(112, 15, 4, 66)
    c.font = 'bold 53px Consolas, monospace'
    c.fillText(String(reserve).padStart(2, '0'), 154, 70, 69)
    this.display.needsUpdate = true
  }
}
