export type Phase = 'title' | 'playing' | 'paused' | 'dead' | 'won'

export class GameState {
  phase: Phase = 'title'
  elapsed = 0
  unlocked = false
  damageFlash = 0

  reset() {
    this.elapsed = 0
    this.unlocked = false
    this.damageFlash = 0
  }
}
