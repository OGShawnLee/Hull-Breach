export type Phase = 'title' | 'playing' | 'paused' | 'dead'

export class GameState {
  phase: Phase = 'title'
  elapsed = 0
  damageFlash = 0
  sectorsCleared = 0
  enemiesEliminated = 0
  seed = 0

  reset(seed: number) {
    this.seed = seed
    this.sectorsCleared = this.enemiesEliminated = 0
    this.elapsed = 0
    this.damageFlash = 0
  }
}
