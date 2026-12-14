export interface Events {
  shot: void
  click: void
  step: void
  screech: void
  sever: void
  impact: void
  hurt: void
  unlock: void
  eliminated: void
  quarantine: void
  stress: void
  bulkhead: void
  seal: void
  fuse: void
  console: void
  arc: void
  reload: void
  stasisCast: void
  stasisHit: void
  stomp: void
  shatter: void
  collect: void
  inventoryReset: void
  holoOpen: void
  holoClose: void
  cursor: void
  useItem: void
  inventoryFull: void
  dry: void
}

/** One bus per session. Subscriptions remain valid across encounter resets. */
export class EventBus {
  private readonly handlers = new Map<keyof Events, Set<() => void>>()

  on(name: keyof Events, handler: () => void) {
    const list = this.handlers.get(name) ?? new Set()
    list.add(handler)
    this.handlers.set(name, list)
    return () => list.delete(handler)
  }

  emit(name: keyof Events) {
    this.handlers.get(name)?.forEach((fn) => fn())
  }
}
