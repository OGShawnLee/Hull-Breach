# Hullbreach v0.5 project map

Use the [player guide](../README.md) for current behaviour, the [controls table](../README.md#controls) for bindings and the [roadmap](../ROADMAP.md) for future work. The playable build has an endless seeded deck, one enemy type, a Plasma Cutter, Stasis, salvage and a real-time inventory. The extra weapon positions and two key slots are placeholders.

[Find a file](#find-a-file) · [Frame order](#frame-order) · [Reset lifecycle](#reset-lifecycle) · [Change a feature](#change-a-feature) · [Verification](#verification) · [Screenshots](#screenshots)

## Find a file

[The HTML shell](../index.html) provides `#game`. [main.ts](../src/main.ts) imports the stylesheet and passes `meridian` ship metadata to one [Engine](../src/core/Engine.ts). Its constructor wires the shared scene, player, enemies, collision boxes, systems, input, audio and overlay. Follow the owning method below before changing a caller.

| Task | Start here | Follow through |
| --- | --- | --- |
| Start, pause, death or replay | [Engine.ts](../src/core/Engine.ts) · `play`, `stop`, `frame` | [GameState.ts](../src/game/GameState.ts) holds phase, elapsed time, damage flash, seed, sectors cleared and enemies eliminated. |
| Bindings and pointer lock | [Input.ts](../src/core/Input.ts) · `down`, `pressed`, `endFrame` | [Player.ts](../src/game/Player.ts) routes actions. Check both gameplay and browsing. |
| Movement, health and focused light | [Player.ts](../src/game/Player.ts) · `Player.update`, `damage`, `SuitLight` | [Collision.ts](../src/physics/Collision.ts) handles sliding and clearance. Rendering and enemy perception share the beam parameters. |
| Inventory and reloads | [Inventory.ts](../src/game/Inventory.ts) · `add`, `takeSelected`, `takeAmmo` | [Weapon.ts](../src/game/Weapon.ts) owns the magazine and reload timer. [CutterMesh.ts](../src/graphics/meshes/CutterMesh.ts) draws the counter. |
| Panel, icons and gaze | [InventoryHolo.ts](../src/graphics/meshes/InventoryHolo.ts) · `draw`, `advance`, `update` | [PlayerMesh.ts](../src/graphics/meshes/PlayerMesh.ts) owns the projector mount, helmet, arm poses, grip and gauges. |
| Camera, fog, lights and resolution | [SceneManager.ts](../src/graphics/SceneManager.ts) · `view`, `muzzleFlash`, `pace`, `draw` | Reuse the flash light. Reduced motion suppresses recoil and shake in the camera. The hand still animates. |
| Laser, impacts and severing | [Combat.ts](../src/game/Combat.ts) · `emit`, `trace`, `advance`, `hit` | [Enemy.ts](../src/game/Enemy.ts) decides damage, pursuit, crawling and death. [EnemyMesh.ts](../src/graphics/meshes/EnemyMesh.ts) owns joints and hitboxes. |
| Stasis timing and effects | [Stasis.ts](../src/game/Stasis.ts) · `Stasis`, `StasisBolt` | `Combat.advanceStasis` resolves travel. `Enemy.freeze` starts the timer. `EnemyMesh.stasis` controls tint and particles. |
| Sector layout or seed | [ShipGenerator.ts](../src/world/ShipGenerator.ts) · `next` | [LevelTypes.ts](../src/world/LevelTypes.ts) declares `Room`, `Ship`, `socket` and labels. [RoomTemplates.ts](../src/world/RoomTemplates.ts) produces dimensions, cover and alcoves. |
| Ramps, voids, railings or branches | [RoomTemplates.ts](../src/world/RoomTemplates.ts) · [Architecture.ts](../src/graphics/meshes/Architecture.ts) | [Collision.ts](../src/physics/Collision.ts) samples surfaces, wall cuts, ledges and sockets. Build the visual and physical layout from the same room data. |
| Circular Arboretum Sanctuary | [Arboretum.ts](../src/graphics/meshes/Arboretum.ts) · [Blossom.ts](../src/graphics/meshes/Blossom.ts) | `garden`, `gardenOutline` and `sanctuary` in RoomTemplates define the 12-sided shell, ramps, benches and console. The tree and petal animation use room-local coordinates. |
| Console, fuse or arc gate | [Interactables.ts](../src/world/Interactables.ts) · [DeviceMesh.ts](../src/graphics/meshes/DeviceMesh.ts) | WorldStream creates devices on reveal. Combat dispatches contact through `shoot` and `freeze`. Audio and Overlay own the feedback and controls. |
| Pacing or encounter balance | [Director.ts](../src/world/Director.ts) · `next` | Pressure, threat selection and recovery cadence feed spawn, speed and supply decisions in the generator. |
| Sector transitions and teardown | [WorldStream.ts](../src/world/WorldStream.ts) · `load`, `enter`, `resolve`, `unload` | [CorridorKit.ts](../src/graphics/meshes/CorridorKit.ts) assembles geometry and targets. [Bulkhead.ts](../src/graphics/meshes/Bulkhead.ts) owns signage, strips and sliding leaves. |
| Case placement, stomp, loot or drops | [Supplies.ts](../src/world/Supplies.ts) · [Pickups.ts](../src/game/Pickups.ts) | [SupplyMesh.ts](../src/graphics/meshes/SupplyMesh.ts) builds the case, ray target and floor models. |
| Shared geometry and textures | [Materials.ts](../src/graphics/Materials.ts) · `alloy`, `canvasMap`, `batch` | Batch rigid pieces only. Keep moving joints, detachable parts and changing displays separate. |
| Cues and subscriptions | [Audio.ts](../src/core/Audio.ts) · `ShipAudio`, `setup`, `update` | [AudioCues.ts](../src/core/AudioCues.ts) maps samples, trims attacks and directs beds, stingers and whispers. Subscribe once to [EventBus.ts](../src/core/EventBus.ts) in the constructor. |
| Title, parallax and hints | [Overlay.ts](../src/ui/Overlay.ts) · `show`, `navigate`, `update` | [style.css](../src/ui/style.css) styles the menu layers. The title camera also reads `Overlay.pointer`. |

## Frame order

[Engine.frame](../src/core/Engine.ts) clamps the step to 0–50 ms. Inactive phases update the overlay. The title also runs `PlayerMesh.idle`, camera placement and scene drawing. Paused and dead phases return before advancing the scene.

During `playing`, preserve this order.

1. **Read input and pose the player.** `SceneManager.pace` samples frame time. Advance the game clock and decay the damage flash. `Player.update` handles inventory input, Stasis, stomp contact, movement, light, weapon and poses. It returns `Actions` for fire, Stasis, stomp, collect and drop. A shot triggers the reusable muzzle flash.
2. **Step every enemy.** Dormant enemies return immediately. Perception, movement, attacks and poses run even during browsing. A hit calls `Player.damage`. The synchronous `hurt` event closes inventory, sets the damage flash and triggers shake and audio.
3. **Place the camera.** `InventoryHolo.advance` samples the resulting open state. Its 150 ms fold drives `SceneManager.view` and the panel. Firing or casting during close cancels the fold before the camera ray is computed. Visibility culling follows camera placement.
4. **Resolve interactions, then combat.** `WorldStream.interact` steps gates and hatches and gives in-range consoles first use of E. A manual pickup may consume an unused E before a bulkhead sees it. `Pickups.update` handles drops, boot contact, debris and collection. `Combat.update` refreshes live targets, projects the lasers and sweeps active projectiles. A Stasis hit changes the next enemy step.
5. **Draw the current inventory and aim the visor.** `InventoryHolo.update` returns the selected cell centre in world space. `PlayerMesh.trackSlot` converts it to chest space and smooths the helmet rotation. The gaze never changes player yaw, pitch or the shot direction.
6. **Resolve the encounter and render.** Death takes priority. Otherwise `WorldStream.resolve` advances hidden construction, checks the quarantine and cargo console locks, updates the bulkhead and handles sector transfer. `ShipAudio.update` reads the final camera, active room and player health once per playing frame. Clear input edges, apply the vignette and call `SceneManager.draw`. The flash fades after rendering.

## Reset lifecycle

`Engine.stop` changes phase, clears input, releases pointer lock, suspends audio and shows the overlay. **Resume** skips the reset block. **Start Game** and **Restart** reuse the existing objects in the following order.

| Owner | What a fresh run restores |
| --- | --- |
| Game state and Engine | Reset elapsed time, damage flash and counters. Roll a 32-bit seed. A decimal `?seed=` overrides only the first start after loading the page. The engine sets `playing` after the reset block. |
| Audio and graphics | Stop run-specific sources and reset audio cooldowns. Keep the context, buses, fallback drones, decoded buffers and subscriptions. Reset flash, recoil and shake. |
| Combat | Hide sight and pulses, recycle plasma bolts and particles, clear debris. Enemy meshes restore detached joints later. |
| Pickups | Hide pooled drops and fragments. WorldStream replaces the case registrations below. |
| Player | Restore spawn, 100 HP, movement, aim, inspection and stomp state. Reset inventory before the weapon, then restore both Stasis cells. |
| Inventory and cutter | Sector 01, closed grid, cursor 0, 12 spare rounds, one Med Pack, cutter equipped and empty key slots. `inventoryReset` hides the panel and clears its fold and cache. The cutter starts horizontal with 10 loaded. |
| World and enemies | `WorldStream.reset` unloads both rooms including surfaces, device targets, dynamic obstacles and detached joints, builds a fresh generator, loads sectors 01 and 02 and seals the entrance behind the origin. Only 01 starts awake. The title uses a separate dormant preview. |

Keep new timers and pools with their owners. Creating new listeners in `play` or `reset` makes later runs process the same event more than once.

## Change a feature

### Hybrid audio

[ShipAudio](../src/core/Audio.ts) creates one Web Audio context on first play. Keep the 18 MP3s in [public/sound/](../public/sound/). Vite serves them at `${import.meta.env.BASE_URL}sound/<name>.mp3` and copies them into `dist/sound/`. The names in [AudioCues.ts](../src/core/AudioCues.ts) omit extensions. Decode each unique name once, including the shared electric arc. Trim to 4 ms before the first sample over 0.015 in magnitude on either channel. Blend loop boundaries in memory and leave the files unchanged.

All four buses feed the same master gain and limiter. Mute changes the master. Pause and death release the heartbeat and fade the master before suspending the context. Resume cancels a pending suspension and continues the same run.

| Bus | Routing and timing |
| --- | --- |
| `sfx` | The ten mapped events use samples as they become available. Their original synths cover loading and failed decodes. Unmapped cues keep their synths. A shot lasts up to 480 ms including its 110 ms tail. Screeches share a 180 ms cooldown. |
| `ambience` | Crossfade from the procedural hull to engineering, reactor or tension over 1.8 s. Hull stress and a quarantine with surviving enemies override the local bed. An outstanding cargo console alone does not sustain quarantine tension. |
| `stingers` | The camera drives the listener. Every 14–28 s the audio director places a clip 8–20 m from the player, waiting for the previous source to end. A clip can repeat only if it is the sole eligible decoded sound. Sector changes fade ineligible stingers over 2.2 s. Only the tram passes through a 650 Hz low-pass before HRTF spatialisation. Audio randomness stays independent of the seeded world director. |
| `helmet` | Keep the heartbeat and stereo whispers dry. Heartbeat and breathing start at 55 HP and grow louder as health falls, lowering the ambience by up to 55%. Healing above 55 HP fades the pulse and restores the ambience. Whispers wait 35–60 s and require less than 45 HP, a blackout or a breathing room. |

### Inventory, items and controls

- `Input.down` reads held keys. `pressed` reads an edge until `endFrame`. Tab or I toggles the grid. Browsing keeps phase `playing`, routes WASD or arrows to the cursor, and passes null input to the cutter. Reload and recharge continue. Escape dismisses the panel first. If the browser releases pointer lock, the next click retries it.
- For a new pickup, start with `PickupKind` in LevelTypes, then update `itemTypes`, `pickupKinds`, stack rules, `Player.useItem`, the floor model, icon and description. Check explicit item branches before extending the union. The existing fallback in `useItem` refills Stasis.
- Treat a pickup as one transaction. Top up ammo stacks to 18, then use an empty slot. If it cannot all fit, leave it on the floor. `denied` limits repeated buzzes. `dropSelected` checks clearance and preserves count. `manualOnly` prevents immediate recollection at the player's feet.
- `Inventory.ammo` sums spare rounds. `requestReload` starts the timer and `takeAmmo` drains stacks on completion. Test dropping the final stack during a reload. Update the counter through `syncAmmo` after transfers.
- For binding changes update [the public controls](../README.md#controls), `Overlay` and any affected hints inside `InventoryHolo.draw`.

### Projection and suit

`SceneManager.addSuit` assigns layer 1 **before** Engine attaches the hologram. The beam and glow share the suit layer. The panel stays on layer 0 so a short camera boom can hide the suit without hiding the grid. Keep `mounts.leftShoulder`, `rightShoulder`, `projector` and `grip` intact. On the chest lens, local +Y points along the projection and −Z faces out.

The canvas and visor use the same `cellX` and `cellY` helpers. Increment `Inventory.revision` when cargo, equipment or key items change. Cursor, HP and visible Stasis fill also invalidate the texture. The shader animates scan lines independently. `Player.update` sends inspection weight to the arm and cutter poses, which lower the weapon and dim its screen.

### Deck, collision and combat

- Coordinates are metres, Y up, travel toward −Z. Points are `[x, z]`. The first socket is at Z = 4, spawn at the origin. Each subsequent `entryZ` equals the previous `exitZ(room)`. Change the common aperture in `socket`. Rooms own their own jamb widths. The old [Level01.ts](../src/world/Level01.ts) remains a fixture for supply tests.
- Keep generation independent of render timing. Use the seeded random stream in `ShipGenerator` for gameplay, including mirror, bay count, cover jitter, ambusher location and supply drops. Start in engineering. Each group of five combat sectors draws every member of `combatRooms` once and avoids repeats across groups. `Director` allows at most two consecutive high-intensity rooms and four sectors between rests. Each `breathing_room` inserts an enemy-free `arboretum` without spending a combat template.
- `generateSupplies` checks the aisle, ribs, spawns, occupied space and stomp clearance. Density sets the fraction of eligible sites. Side rooms and the reactor bridge receive a bonus case. `Pickups.attach` registers intact cases, `breakCase` removes each target and box once, and `detach` retires cases and pooled objects by owner. Laser and Stasis traces leave cases intact.
- `roomBounds` creates perimeter, cargo, rear seal and moving leaf AABBs. `isPerimeter` classifies by identity, independent of array order. Keep `levelBounds` for rectangular placement checks. Movement, sight and camera clearance use boxes. Shots use the registered mesh arrays. Drive leaf positions and `slideDoor` with the same progress.
- `WorldStream` owns stable collision and enemy arrays, Combat and Pickups. Two loaded rooms share the scene. The next room has bounds, cases and dormant enemies immediately. `CorridorKit.prepare` assembles its rigid scenery one piece per playing frame. Reveal finishes any pending work before registering the target array and waking the room. Quarantine requires every enemy in the active room dead. Cargo also requires the balcony terminal. The E input doubles as manual collection. Proximity also opens a cyan hatch.
- After the player moves 2.55 m through a fully open hatch, the camera has cleared the old wall. Unload the old room, promote its neighbour, bump `sectorsCleared`, `Inventory.sector` and `revision`, seal the rear and load the new neighbour. `eliminated` counts kills separately. `SceneManager.draw` shares three fixed point lights across visible rooms, selects fog and ambient levels, and repositions dust and sparks.
- `Combat.register` and `unregister` own all six `userData.part` mappings. Preserve `head`, `torso`, `leftArm`, `rightArm`, `leftLeg` and `rightLeg`. `Combat.hit` attaches a severed joint to the scene. Unregister removes pending tumbles and calls `Enemy.reset` to reparent joints even after their timers expire. Remove surface lists and AABBs by identity before `disposeTree` frees per-room geometry, materials, instanced attributes and maps. Mark reusable module assets with `shared`. Keep caches independent of sector ID.
- Stasis spends five seconds of unscaled game time. Only the affected part of each enemy step runs at 0.25×, including motion, attack and pose. A repeat hit refreshes the duration.

### Verticality and engineer devices

- Each surface stores `[minX, maxX, minZ, maxZ, yStart, yEnd, axis]`. The heights run from the minimum to maximum coordinate, including along Z. Keep sockets at Y = 0. A location has a single walkable elevation. Never create an accessible underpass beneath a height patch.
- `floorHeight` drives player and enemy roots, cases, drops, fragments and severed limbs. The camera clamp, suit lighting and projected inventory move with the player. Preserve the world-space cutter grip and the camera’s centre ray. The cargo profile in `gallery` also guides pursuit at the ramp mouths.
- The gallery is 2.4 m high. The charge gate spans the reactor grate. Engineering opens on the rim, and the ward and maintenance branches extend sideways. Rails share endpoints with collision segments. Model the pharmacy sill and header separately so centre shots pass through. Keep the original `levelBounds` fixture unchanged.
- Add a device variant to `Device`, place it in the template and connect its state and procedural view. Devices are created once on reveal. Keep moving leaves, relay, screen, arc ribbons and instanced turbine separate from rigid batches. Only the cutter breaks a fuse. Stasis retracts the barrier and scales its cycle by 0.25 for five unscaled seconds. Pause stops the timer. Damage occurs on contact with live arcs.
- Keep the stable floor array and device target lists. Unregister device owners, remove solids and surfaces by identity and detach cases and enemies before disposing the room tree. Reset can interrupt incremental construction. Do not add room-scoped event listeners or point lights.

### Circular Arboretum Sanctuary

[Reflection.ts](../src/game/Reflection.ts) uses the four bench angles and radius in `garden`. On the plaza floor, E in front of a bench starts a reversible turn and sit. The same key returns the player to the saved standing position and view. Player consumes the input before devices and pickups and drives both PlayerMesh and SceneManager from the same pose. Simulation time continues without a rest bonus.

The tree is centred in a 24.4 m wide, 32 m long room. Both sockets and overlooks stay at Y = 0. Each side descends 3.8 m over 8.1 m, crosses a 6.8 m flat strip and climbs 8.1 m to the opposite landing. The plaza spans 15.2 m between the inner rails. Benches follow a 5.3 m radius, leaving a continuous walk behind them. Floor patches meet only at matching heights. Keep the upper galleries at 4.5, 9 and 13.5 m out of the walkable surface list. `roomBounds` follows the angled walls, extends rails down to the plaza and fills the octagonal planter with boxes.

`CorridorKit.prepare` advances the dedicated builder before fitting the common bulkheads. Batch rigid sections with vertex shading, keep the 390 blossom clusters in one instanced draw and animate petals as points. The windows have their own material so the power transition cannot brighten shared corridor materials. The scene lends the room its three lamps for the canopy, skylight and exit. All room-owned geometry, materials and maps live under the kit root for `disposeTree`, including during interrupted assembly.

When the entry opens, `SceneManager.draw` assigns two lamps to the tree and skylight. Player distance from the hatch drives the fog, sky and key light blend. The third lamp fades out at the threshold and back in at the exit before the rear seal closes. The engineering bed continues across the seal when already playing. Pipe bangs are the only eligible sanctuary stinger. Suit health cues still follow HP.

Use E on the botanical console beside the tree to bring up the growth lights and balcony windows. The exit is always available. A medical supply case sits beside the benches.

## Verification

From a fresh checkout run `bun install`. [package.json](../package.json) defines the commands, [tsconfig.json](../tsconfig.json) checks `src` with `strict` and `noUncheckedIndexedAccess`, and [vite.config.ts](../vite.config.ts) configures the production bundle.

```sh
bun test
bun run typecheck
bun run build
```

[Inventory.test.ts](../tests/Inventory.test.ts) covers loadout, wrapping, stacking, full-grid rejection, withdrawals and damage dismissal. [Supplies.test.ts](../tests/Supplies.test.ts) covers density, deterministic placement, clearances and blocked approaches. [ShipGenerator.test.ts](../tests/ShipGenerator.test.ts) checks seed replay, socket continuity, spawns, pacing, doorway clearance and both alcove orientations. [Architecture.test.ts](../tests/Architecture.test.ts) checks interpolation, connected slopes, rail containment, device replay and pharmacy sightlines. For rendering, sound and lifecycle changes, run `bun run dev` or `bun run preview` after building. Watch the browser console during the relevant checks.

| Check | Expected result and visual reference |
| --- | --- |
| Start and pause | Check [menu depth](../docs/screenshots/briefing.jpg), controls, audio toggle and reduced motion. Start with pointer lock. Pause mid-Stasis, then resume with the same remaining time. |
| Audio | [Audio.test.ts](../tests/Audio.test.ts) checks the asset list, trim, loop boundaries, bed priority, cooldowns and health thresholds. In preview start a run, check 18 successful MP3 responses and a clean console, then check mute, pause, resume and restart without duplicate downloads or overlapping loops. |
| Combat | Aim past cover, rotate with both keys, fire and reload. Test both Stasis bindings. Check the [tint](../docs/screenshots/stasis.jpg), slowdown, [crawl](../docs/screenshots/crawler.jpg) and a single loot drop after two stomps. |
| Salvage | Shoot one [case](../docs/screenshots/supply-case.jpg) and stomp another. Check passage and sight through both spots. Collect one drop by proximity and one with E. |
| Projection | Navigate all 12 slots. Check [helmet and gauges](../docs/screenshots/inventory.jpg), narrow views and wall clearance. Use both packs, drop and recover partial ammo, try a full grid and fire during close. Let an [approaching creature](../docs/screenshots/live-inventory.jpg) interrupt browsing. |
| Stream | Load `?seed=8`. Cross engineering, quarantined cargo, blacked-out med ward, arboretum, stressed maintenance and blacked-out reactor. Confirm five seals, the SUIT counter, a blocked amber exit until the last kill and dormant enemies behind closed doors. |
| Sanctuary | In sector 04 compare the [entry overlook](../docs/screenshots/arboretum-overlook.jpg) and [powered plaza](../docs/screenshots/arboretum-plaza.jpg). Walk both slopes, check rail and planter containment, open the case and activate the lights with E. Check the exit also works without power. Verify fewer than 40 room draws and clean teardown on exit and reset. |
| Elevation and devices | Test pursuit and a shot down from cargo, the console plus quarantine, an elevated drop, a fuse shot through the ward window, both side hatches and a timed reactor sprint. Verify that Stasis leaves the fuse intact and a live crossing hurts. Repeat with random seeds and compare device, surface, collider and hitbox counts after each seal. |
| Lifecycle | Restart after [death](../docs/screenshots/signal-lost.jpg). Check the reset table, clean hitbox and ray registries, no old limbs, intact cases and a new seed. Compare renderer geometry, texture and program counts at similar camera positions over repeated room cycles. |

## Screenshots

[docs/screenshots](../docs/screenshots/) holds documentation JPEGs. Keep them out of `src`, `public` and the runtime asset graph. Geometry and textures are procedural. Audio combines samples and synthesis. Reuse stable names when refreshing the same view. Link from the public README with `docs/screenshots/…` and from this file with `../docs/screenshots/…`. Check case-sensitive paths, alt text and current controls. Keep local capture scripts, machine paths and obsolete menu versions out of the repository.
