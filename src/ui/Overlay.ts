import type { Phase, GameState } from '../game/GameState'
import { randomSource, shipMark } from '../graphics/Materials'
import type { Ship } from '../world/LevelTypes'

const icon = (path: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">${path}</svg>`
const controls = [
  ['W A S D', 'Move'],
  ['Mouse', 'Look'],
  ['Shift', 'Sprint'],
  ['RMB', 'Aim and focus light'],
  ['LMB', 'Fire cutter'],
  ['Q / Space', 'Rotate barrel'],
  ['C / MMB', 'Cast Stasis while aiming'],
  ['F', 'Stomp crate or downed enemy'],
  ['E', 'Use / collect / sit / stand'],
  ['Tab / I', 'Open RIG Inventory'],
  ['R', 'Reload'],
  ['Esc', 'Pause'],
]

/** Hand-drawn stencil glyphs with seeded metal pitting. */
function wordmark(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d')!
  const glyphs: Record<string, string> = {
    H: 'M0 0H19V38H39V0H58V100H39V56H19V100H0Z',
    U: 'M0 0H19V82H39V0H58V88L46 100H12L0 88Z',
    L: 'M0 0H19V82H51V100H0Z',
    B: 'M0 0H46L57 11V41L48 49 58 56V89L47 100H0ZM19 17V41H38V17ZM19 58V83H39V58Z',
    R: 'M0 0H47L58 11V53L47 63 61 100H40L27 65H19V100H0ZM19 17V47H39V17Z',
    E: 'M0 0H52V18H19V39H48V56H19V82H52V100H0Z',
    A: 'M0 100L18 0H46L64 100H44L41 79H23L20 100ZM26 62H38L32 19Z',
    C: 'M12 0H46L58 12V36H39V18H19V82H39V62H58V88L46 100H12L0 88V12Z',
  }
  const widths: Record<string, number> = { L: 51, E: 52, A: 64, R: 61 }
  c.scale(5, 5)
  const ink = c.createLinearGradient(0, 0, 0, 210)
  ink.addColorStop(0, '#edf2e9')
  ink.addColorStop(0.65, '#d3dfd8')
  ink.addColorStop(1, '#9fb4b0')
  c.fillStyle = ink
  for (const [word, y] of [
    ['HULL', 0],
    ['BREACH', 109],
  ] as const) {
    let x = 0
    for (const letter of word) {
      c.save()
      c.translate(x, y)
      c.fill(new Path2D(glyphs[letter]!), 'evenodd')
      c.restore()
      x += (widths[letter] ?? 58) + 7
    }
  }
  c.globalCompositeOperation = 'destination-out'
  const rand = randomSource(124)
  for (let i = 0; i < 34000; i++) {
    c.globalAlpha = 0.08 + rand() * 0.74
    const s = 0.13 + rand() ** 5 * 0.86
    c.fillRect(rand() * 390, rand() * 210, s * (1 + rand() ** 6 * 3), s * 0.61)
  }
  for (let i = 0; i < 74; i++) {
    c.globalAlpha = rand() * 0.44
    c.fillRect(rand() * 380, rand() * 210, rand() * 21, rand() * 0.31)
  }
  c.globalAlpha = 0.12
  for (let y = 1; y < 210; y += 2.3) c.fillRect(0, y, 390, 0.49)
  c.globalAlpha = 0.93
  for (const x of [0, 65, 130, 188, 260, 325]) c.fillRect(x, 149, 56, 0.85)
  c.fillRect(0, 39, 248, 0.83)
}

type Page = 'main' | 'controls' | 'briefing'

export class Overlay {
  private readonly motion = matchMedia('(prefers-reduced-motion: reduce)')
  private page: Page = 'main'
  private targetX = 0
  private targetY = 0
  readonly pointer = { x: 0, y: 0 }
  private readonly el = document.createElement('section')
  private readonly vignette = document.createElement('div')
  private readonly bench = document.createElement('div')
  private readonly play: HTMLButtonElement
  private readonly menu: HTMLElement
  private readonly guide: HTMLElement

  constructor(host: HTMLElement, level: Ship, onPlay: () => void, onSound: (enabled: boolean) => void) {
    this.vignette.className = 'vignette'
    this.vignette.innerHTML = '<div></div>'
    this.el.innerHTML = `
      <header><div class="ship">
        <svg viewBox="0 0 42 36" aria-hidden="true" fill="currentColor"><path d="${shipMark}"/></svg>
        ${level.ship}<i></i><span>DECK ${level.deck}</span></div>
        <button id="sound" aria-label="Toggle audio" aria-pressed="true"><span class="bars"><b></b><b></b><b></b><b></b><b></b></span><span>AUDIO ON</span></button>
      </header>
      <div class="stage"><div class="menu">
        <canvas id="title" width="1930" height="1045" aria-label="Hullbreach" role="img"></canvas>
        <h1></h1>
        <dl class="summary">
          <div><dt>Sectors cleared</dt><dd></dd></div>
          <div><dt>Enemies eliminated</dt><dd></dd></div>
          <div><dt>Run seed</dt><dd></dd></div>
        </dl>
        <nav class="panel" aria-label="Main menu"><button id="play">${icon(
          '<path fill="currentColor" stroke="none" d="M5 3 21 12 5 21Z"/>'
        )}<span>START GAME</span><i></i></button>
        <button id="briefing">${icon(
          '<path d="M5 2h10l4 4v16H5z M14 2v6h5M8 12h8M8 16h6"/>'
        )}<span>MISSION BRIEFING</span><i></i></button>
        <button id="controls">${icon(
          '<rect x="1" y="5" width="22" height="14" rx="1.6"/><path stroke-dasharray="2 2" d="M5 9H20 M5 12H20"/><path d="M8 15H16"/>'
        )}<span>CONTROLS</span><i></i></button></nav>
      </div>
      <article class="guide panel" aria-labelledby="pageTitle">
        <h2 id="pageTitle"></h2>
        <div class="bindings">
        ${controls.map(([key, action]) => `<div><span>${action}</span><kbd>${key}</kbd></div>`).join('')}
        <p>WASD or arrows to navigate. Enter or Space to use. X to drop. Tab, I or Esc to close. Enemies keep moving.</p>
        </div>
        <div class="brief">
          <h3>Deck ${level.deck} &nbsp; / &nbsp; Sector transit</h3>
          <p>Push through as many sectors as you can. Approach a cyan door or press E to open it. In quarantine, kill every creature to release the lock. A focused beam attracts them. Doors seal behind you.</p>
          <h3>Engineering</h3>
          <p>Use E at cyan screens. Release cargo exits from the balcony. Shoot yellow fuses through broken glass. Aim and press C to slow an arc gate for five seconds.</p>
          <h3>Cut the limbs</h3>
          <p>Use Stasis for five seconds of slow motion on a target. Sever a leg, then stomp the crawler or cut a second limb.</p>
          <h3>Salvage</h3>
          <p>Look beside cargo stacks for green latches. Shoot a case to break it from a distance or stomp it to save ammo. Fallen creatures also drop supplies when stomped.</p>
        </div>
        <button id="back">${icon('<path d="M20 12H4m7-7-7 7 7 7"/>')} BACK <kbd>ESC</kbd></button>
      </article></div>
      <footer><span>V 0.5</span><span>${icon(
        '<path d="M3 16v-5a9 9 0 0 1 18 0v5M3 13h4v8H5a2 2 0 0 1-2-2zM21 13h-4v8h2a2 2 0 0 0 2-2z"/>'
      )} HEADPHONES RECOMMENDED</span></footer>`
    this.bench.className = 'bench-prompt'
    host.append(this.vignette, this.bench, this.el)
    const get = <T extends HTMLElement>(s: string) => this.el.querySelector<T>(s)!
    this.play = get('#play')
    this.menu = get('.menu')
    this.guide = get('.guide')
    wordmark(get('#title'))
    this.play.onclick = onPlay
    get('#controls').onclick = () => this.navigate('controls')
    get('#briefing').onclick = () => this.navigate('briefing')
    get('#back').onclick = () => this.navigate('main')
    const audio = get('#sound')
    audio.onclick = () => {
      const enabled = audio.getAttribute('aria-pressed') !== 'true'
      audio.setAttribute('aria-pressed', String(enabled))
      audio.lastElementChild!.textContent = enabled ? 'AUDIO ON' : 'AUDIO OFF'
      onSound(enabled)
    }
    this.el.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || this.motion.matches) return
      this.targetX = (e.clientX / innerWidth) * 2 - 1
      this.targetY = (e.clientY / innerHeight) * 2 - 1
    })
    this.el.addEventListener('pointerleave', () => {
      this.targetX = this.targetY = 0
    })
    window.addEventListener('keydown', (e) => {
      if (this.el.hidden || e.repeat) return
      if (e.code === 'Escape' && this.page !== 'main') this.navigate('main')
      else if (e.code === 'Enter' && this.page === 'main' && !(e.target instanceof HTMLButtonElement))
        onPlay()
      else if (this.page === 'main' && (e.code === 'ArrowUp' || e.code === 'ArrowDown')) {
        const buttons = Array.from(this.menu.querySelectorAll('button'))
        const current = buttons.findIndex((b) => b === document.activeElement)
        buttons[
          (Math.max(0, current) + (e.code === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length
        ]!.focus()
      }
    })
  }

  update(dt: number) {
    if (this.el.hidden) return
    const p = this.pointer
    const x = this.motion.matches ? 0 : this.targetX,
      y = this.motion.matches ? 0 : this.targetY
    if (Math.abs(x - p.x) + Math.abs(y - p.y) < 0.0005) return
    const amount = 1 - Math.exp(-dt * 8.5)
    p.x += (x - p.x) * amount
    p.y += (y - p.y) * amount
    this.el.style.setProperty('--mx', p.x.toFixed(4))
    this.el.style.setProperty('--my', p.y.toFixed(4))
  }

  private navigate(page: Page, focus = true) {
    const previous = this.page
    const main = page === 'main'
    this.page = page
    this.el.classList.toggle('deep', !main)
    this.menu.inert = !main
    this.guide.inert = main
    if (!main) {
      this.guide.querySelector('h2')!.textContent = page === 'controls' ? 'Controls' : 'Mission briefing'
      this.guide.querySelector<HTMLElement>('.bindings')!.hidden = page !== 'controls'
      this.guide.querySelector<HTMLElement>('.brief')!.hidden = page !== 'briefing'
      this.guide.scrollTop = 0
      if (focus) this.guide.querySelector('button')!.focus({ preventScroll: true })
    } else if (focus && previous !== 'main') {
      this.menu.querySelector<HTMLButtonElement>('#' + previous)!.focus({ preventScroll: true })
    }
  }

  benchPrompt(action: string) {
    const label = action ? `[ E ]   ${action}` : ''
    if (this.bench.textContent !== label) this.bench.textContent = label
  }

  show(phase: Phase, stats?: GameState) {
    this.benchPrompt('')
    this.el.hidden = phase === 'playing'
    if (this.el.hidden) return
    this.navigate('main', false)
    const title = phase === 'title'
    this.menu.querySelector('canvas')!.hidden = !title
    const headline = this.menu.querySelector('h1')!
    headline.hidden = title
    headline.textContent = phase === 'paused' ? 'PAUSED' : 'SIGNAL LOST'
    const summary = this.menu.querySelector<HTMLElement>('.summary')!
    summary.hidden = title
    if (stats) {
      const [sectors, kills, seed] = summary.querySelectorAll('dd')
      sectors!.textContent = String(stats.sectorsCleared).padStart(2, '0')
      kills!.textContent = String(stats.enemiesEliminated).padStart(2, '0')
      seed!.textContent = String(stats.seed)
    }
    this.play.querySelector('span')!.textContent = title
      ? 'START GAME'
      : phase === 'paused'
      ? 'RESUME'
      : 'RESTART'
  }

  hurt(amount: number) {
    this.vignette.style.setProperty('--hit', String(amount))
  }
}
