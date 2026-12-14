import type { Level } from './LevelTypes'

/** Fixed v0.3 deck kept as a supply-placement regression fixture. */
export const level01: Level = {
  ship: 'ASV MERIDIAN',
  deck: '07',
  width: 7.6,
  height: 4.8,
  entryZ: 4,
  bayLength: 4,
  bays: 12,
  emergencyBays: [1, 3, 6, 8, 11],
  start: [-0.45, 0],
  crates: [
    { center: [-2.44, -4.8], size: [1.34, 1.28, 1.62] },
    { center: [2.18, -9.4], size: [1.75, 1.48, 1.55] },
    { center: [2.63, -10.95], size: [1.05, 0.88, 1.15] },
    { center: [-1.66, -16.8], size: [2.05, 1.22, 1.41] },
    { center: [2.42, -23.5], size: [1.42, 1.54, 1.88] },
    { center: [-2.31, -26.75], size: [1.53, 1.05, 1.46] },
    { center: [1.57, -32], size: [1.93, 1.32, 1.66] },
    { center: [-2.4, -38.6], size: [1.47, 1.51, 2] },
  ],
  supplyDensity: 0.5,
  supplyDrops: ['plasma', 'stasis', 'med'],
  enemies: [
    { at: [0.32, -13.4], wakeDistance: 7.5, speed: 1.39, drop: 'med' },
    { at: [-2.32, -21.5], wakeDistance: 8.5, speed: 1.65, drop: 'plasma' },
    { at: [1.14, -37.5], wakeDistance: 9, speed: 2.05, drop: 'stasis' },
  ],
}
