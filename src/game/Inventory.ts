import type { EventBus } from '../core/EventBus'
import type { PickupKind } from '../world/LevelTypes'

export const columns = 4
export const rows = 3
export const stackLimit = 18
export const itemTypes = { plasma: 'plasma_ammo', med: 'med_pack', stasis: 'stasis_pack' } as const
export type ItemType = (typeof itemTypes)[PickupKind]
export interface Item {
  type: ItemType
  count: number
}
export const pickupKinds: Record<ItemType, PickupKind> = {
  plasma_ammo: 'plasma',
  med_pack: 'med',
  stasis_pack: 'stasis',
}

export class Inventory {
  readonly slots: (Item | null)[] = Array(columns * rows).fill(null)
  readonly weapons: (string | null)[] = ['Plasma Cutter', null, null, null]
  readonly keyItems: (string | null)[] = [null, null]
  sector = 1
  cursor = 0
  open = false
  revision = 0

  constructor(private readonly bus: EventBus) {
    bus.on('hurt', () => this.close())
    this.reset()
  }

  reset() {
    this.open = false
    this.sector = 1
    this.cursor = 0
    this.slots.fill(null)
    this.slots[0] = { type: 'plasma_ammo', count: 12 }
    this.slots[1] = { type: 'med_pack', count: 1 }
    this.weapons.fill(null)
    this.weapons[0] = 'Plasma Cutter'
    this.keyItems.fill(null)
    this.revision++
    this.bus.emit('inventoryReset')
  }

  toggle() {
    if (this.open) return this.close()
    this.open = true
    this.bus.emit('holoOpen')
  }

  close() {
    if (!this.open) return
    this.open = false
    this.bus.emit('holoClose')
  }

  move(dx: number, dy: number) {
    const x = ((this.cursor % columns) + dx + columns) % columns
    const y = (Math.floor(this.cursor / columns) + dy + rows) % rows
    const next = y * columns + x
    if (this.cursor === next) return
    this.cursor = next
    this.bus.emit('cursor')
  }

  get selected() {
    return this.slots[this.cursor] ?? null
  }

  get ammo() {
    return this.slots.reduce((total, slot) => total + (slot?.type === 'plasma_ammo' ? slot.count : 0), 0)
  }

  takeSelected() {
    const item = this.selected
    if (item) {
      this.slots[this.cursor] = null
      this.revision++
    }
    return item
  }

  /** A floor pickup is atomic. Check capacity before topping up any stacks. */
  add(type: ItemType, count = 1) {
    const ammo = type === 'plasma_ammo'
    if (!Number.isInteger(count) || count < 1 || count > (ammo ? stackLimit : 1)) return false
    const empty = this.slots.indexOf(null)
    if (empty < 0) {
      if (!ammo) return false
      const space = this.slots.reduce(
        (sum, slot) => sum + (slot?.type === type ? stackLimit - slot.count : 0),
        0
      )
      if (space < count) return false
    }
    if (ammo) {
      for (const slot of this.slots) {
        if (slot?.type !== type) continue
        const transfer = Math.min(stackLimit - slot.count, count)
        slot.count += transfer
        count -= transfer
        if (!count) break
      }
    }
    if (count) this.slots[empty] = { type, count }
    this.revision++
    return true
  }

  takeAmmo(requested: number) {
    if (!Number.isInteger(requested) || requested <= 0) return 0
    let taken = 0
    for (const [index, slot] of this.slots.entries()) {
      if (slot?.type !== 'plasma_ammo') continue
      const transfer = Math.min(requested - taken, slot.count)
      taken += transfer
      slot.count -= transfer
      if (!slot.count) this.slots[index] = null
      if (taken === requested) break
    }
    if (taken) this.revision++
    return taken
  }
}
