export class Input {
  private readonly keys = new Set<string>()
  private readonly edge = new Set<string>()
  dx = 0
  dy = 0
  dragMode = false
  active = false

  constructor(
    private readonly canvas: HTMLCanvasElement,
    onPause: () => void,
    dismissInventory: () => boolean
  ) {
    let dismissedAt = -Infinity
    window.addEventListener('keydown', (e) => {
      if (!this.active) return
      if (e.code === 'Escape') {
        e.preventDefault()
        if (e.repeat) return
        if (dismissInventory()) dismissedAt = performance.now()
        else onPause()
        return
      }
      if (['Tab', 'Space', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code))
        e.preventDefault()
      if (!e.repeat) this.press(e.code)
    })
    window.addEventListener('keyup', (e) => this.keys.delete(e.code))
    canvas.addEventListener('contextmenu', (e) => e.preventDefault())
    canvas.addEventListener('mousedown', (e) => {
      if (!this.active) return
      e.preventDefault()
      if (this.dragMode && !document.pointerLockElement) this.start()
      this.press('Mouse' + e.button)
    })
    window.addEventListener('mouseup', (e) => this.keys.delete('Mouse' + e.button))
    document.addEventListener('mousemove', (e) => {
      if (!this.active) return
      this.dx += e.movementX
      this.dy += e.movementY
    })
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement === canvas) {
        this.dragMode = false
        if (!this.active) document.exitPointerLock()
      } else if (this.active && !this.dragMode) {
        // Some browsers reserve Escape for releasing pointer lock, even without a keydown.
        if (dismissInventory() || performance.now() - dismissedAt < 250) this.dragMode = true
        else onPause()
      }
    })
    window.addEventListener('blur', () => {
      if (this.active) onPause()
    })
  }

  start() {
    this.active = true
    // When embedded without pointer-lock permission, keep windowed mouse look usable.
    this.dragMode = true
    try {
      this.canvas.requestPointerLock?.()?.catch(() => {
        this.dragMode = true
      })
    } catch {
      this.dragMode = true
    }
  }

  stop() {
    this.active = false
    this.keys.clear()
    this.endFrame()
    if (document.pointerLockElement === this.canvas) document.exitPointerLock()
  }

  private press(key: string) {
    this.keys.add(key)
    this.edge.add(key)
  }

  down(...keys: string[]) {
    return keys.some((key) => this.keys.has(key))
  }
  pressed(...keys: string[]) {
    return keys.some((key) => this.edge.has(key))
  }

  get castStasis() {
    return this.pressed('KeyC', 'Mouse1')
  }
  get stomp() {
    return this.pressed('KeyF')
  }
  get collect() {
    return this.pressed('KeyE')
  }

  endFrame() {
    this.dx = this.dy = 0
    this.edge.clear()
  }
}
