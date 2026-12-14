import type { Scenario } from './LevelTypes'

export const highIntensity = (scenario: Scenario) =>
  scenario === 'blackout' || scenario === 'quarantine' || scenario === 'hull_stress'

/** Draw each emergency once per bag. Recovery interrupts streaks even across bag boundaries. */
export class Director {
  private threats: Scenario[] = []
  private streak = 0
  private sinceRest = 0

  constructor(private readonly random: () => number) {}

  next(id: number) {
    const pressure = 1 - Math.exp(-(id - 1) / 12)
    let scenario: Scenario
    if (id === 1) scenario = 'patrol'
    else if (this.sinceRest >= 4 || this.streak === 2 || (this.sinceRest >= 3 && this.random() < 0.36))
      scenario = 'breathing_room'
    else if (id > 5 && this.random() > 0.55 + pressure * 0.28) scenario = 'patrol'
    else {
      if (!this.threats.length) this.threats = ['quarantine', 'blackout', 'hull_stress']
      scenario = this.threats.splice(Math.floor(this.random() * this.threats.length), 1)[0]!
    }
    this.streak = highIntensity(scenario) ? this.streak + 1 : 0
    this.sinceRest = scenario === 'breathing_room' ? 0 : this.sinceRest + 1
    const count =
      scenario === 'breathing_room'
        ? 0
        : scenario === 'blackout'
        ? 1 + Number(this.random() < pressure)
        : scenario === 'patrol'
        ? 1 + Math.floor(this.random() * (1 + pressure * 2))
        : 2 + Number(this.random() < pressure)
    return { scenario, count, pressure }
  }
}
