# Hullbreach v0.2 project map

Start with the symptom or feature in the table. Links point to the source files. The [play guide](../README.md) describes controls and expected behavior. The [roadmap](../ROADMAP.md) covers future work.

## Startup and frame order

[Open the HTML shell](../index.html) to find `#game`. [main.ts](../src/main.ts) imports the stylesheet and passes `level01` to [Engine.ts](../src/core/Engine.ts). The engine creates one scene, player, enemy set, combat simulation, event bus and overlay per session.

1. `Engine.frame` clamps elapsed time to 0.05 seconds. The title runs `PlayerMesh.idle` and menu parallax. Paused and end screens keep the last rendered frame.
2. During play, `Player.update` reads input, moves, updates the light, advances the weapon and poses both meshes. It returns `Actions` with fire, Stasis, stomp contact and collect flags. A shot triggers the reusable muzzle light. Each `Enemy.update` advances perception, movement, attacks and pose.
3. `SceneManager.view` places the camera and applies recoil and shake. `Pickups.update` resolves stomps and collection. `Combat.update` projects the sight and sweeps both projectile types against the current surfaces. Stasis hits affect the next enemy step.
4. Engine checks the encounter outcome, calls `Input.endFrame` and draws the scene. The flash intensity falls after drawing. Only active gameplay advances simulation timers.

## Where to make a change

| Task | Start here | Follow through |
| --- | --- | --- |
| Start, pause, restart, victory | [Engine.ts](../src/core/Engine.ts) · `play`, `stop`, `frame` | [GameState.ts](../src/game/GameState.ts) owns phase, elapsed time, damage flash and unlock state. The engine checks enemy deaths and exit proximity. |
| Key binding or mouse look | [Input.ts](../src/core/Input.ts) · pointer lock, `down`, `pressed` | [Player.ts](../src/game/Player.ts) consumes movement and look. [Weapon.ts](../src/game/Weapon.ts) consumes fire, rotate and reload. Update the control hints too. |
| Suit, gait, hand alignment, health | [PlayerMesh.ts](../src/graphics/meshes/PlayerMesh.ts) · `helmet`, `arm`, `pose`, `support`, `health` | `Player.damage` owns HP. `Player.update` supplies `Motion` and passes the right-hand `grip` to the weapon. |
| Stasis charge, projectile, slowing | [Stasis.ts](../src/game/Stasis.ts) · `Stasis`, `StasisBolt`, duration and scale | Aim + C or middle-click spends one cell. `PlayerMesh.stasis` sets arc draw ranges. `Combat.advanceStasis` calls `Enemy.freeze`. The debuff uses elapsed game seconds while AI, attacks and the local pose clock use scaled time. `EnemyMesh.stasis` controls per-enemy tint and particles. |
| Stomp, supplies, pickups | [Pickups.ts](../src/game/Pickups.ts) · `stomp`, `spawn`, `update` | F starts a pose in Player.ts. Boot contact triggers a forward test once. `Enemy.stomp` allows a single drop per crawler or corpse. E extends walk-over range. `Player.collect` applies rewards and leaves unusable packs in place. |
| Recoil, impact shake, flash | `SceneManager.muzzleFlash`, `view`, `draw` | The scene keeps one flash light. Hurt and sever events start shake. Reduced motion suppresses camera offsets. Weapon recoil still drives the hand pose. |
| Camera, fog, light, performance | [SceneManager.ts](../src/graphics/SceneManager.ts) · `view`, `flashlight`, `draw`, `pace` | `SuitLight` in Player.ts supplies beam geometry to rendering and enemy perception. `Enemy.update` accumulates exposure. `pace` adjusts render resolution. |
| Ammo, barrel rotation, shot pattern | [Weapon.ts](../src/game/Weapon.ts) · `Weapon`, `PlasmaCutter`, `Shot` | [CutterMesh.ts](../src/graphics/meshes/CutterMesh.ts) provides barrel, muzzle and ammo display. [Combat.ts](../src/game/Combat.ts) uses `emit` for three rays, `advance` for travel and `hit` for impacts. |
| Enemy behavior or limb hits | [Enemy.ts](../src/game/Enemy.ts) · `update`, `hit` | [EnemyMesh.ts](../src/graphics/meshes/EnemyMesh.ts) defines joints, poses and `userData.part` tags. Combat maps hitboxes to enemies at construction and detaches severed joints. |
| Deck layout or encounter tuning | [Level01.ts](../src/world/Level01.ts) · crates, lighting, spawns | [LevelTypes.ts](../src/world/LevelTypes.ts) defines `Level` and `exitZ`. Pass another level from main.ts. [CorridorKit.ts](../src/graphics/meshes/CorridorKit.ts) builds geometry, ray targets and animated doors. |
| Supply placement and appearance | [Supplies.ts](../src/world/Supplies.ts) · `generateSupplies` | `CorridorKit` generates sites from cargo bounds once per deck. Set `supplyDensity` (0–1 per eligible stack) and `supplyDrops` in Level01.ts. [SupplyMesh.ts](../src/graphics/meshes/SupplyMesh.ts) builds the green-latched cases, cartridges, med kits and batteries. |
| Walking through cover, camera clipping, blocked shots | [Collision.ts](../src/physics/Collision.ts) · `levelBounds`, `slide`, `clearance` | Movement and sight clearance use boxes. Shots use `CorridorKit.targets` and Three.js raycasts. Check both representations when adding solid geometry. |
| Palette, generated textures, geometry | [Materials.ts](../src/graphics/Materials.ts) · `alloy`, `canvasMap`, `batch` | The mesh builders consume these helpers. Keep moving joints and changing displays separate from rigid batches. |
| Sound or event feedback | [EventBus.ts](../src/core/EventBus.ts) · `Events`, `emit`, `on` | [Audio.ts](../src/core/Audio.ts) synthesizes cues. Engine also subscribes to `hurt`. Subscriptions persist across restarts. |
| Menus, hints, parallax | [Overlay.ts](../src/ui/Overlay.ts) · `show`, `navigate`, `update` | [style.css](../src/ui/style.css) styles the layers. The title camera also receives `Overlay.pointer`. Check keyboard navigation and reduced motion. |

## Integration details

- **Coordinates.** Metres, Y up, travel toward −Z. Level points are `[x, z]` at floor height. `levelBounds` returns four perimeter boxes first. Enemy steering treats subsequent boxes as cargo.
- **Suit attachments.** Add pieces to `PlayerMesh.mounts.leftShoulder` and `rightShoulder` at the animated upper-arm pivots. `mounts.projector` sits on the chest lens. Its local +Y points along the projection and −Z faces out. The title insignia hides in `pose`. Preserve the lens and glow when replacing the projection.
- **Breakable cases.** `levelBounds` builds permanent collision. The generator reserves an approach beside cargo and avoids the aisle, ribs and spawns. `Combat.advance` and `Pickups.stomp` call `Pickups.breakCase` with the same ray target. It removes the target and obstacle in place before dropping loot once. Keep the case outside `batch`. Sight and Stasis traces leave cases intact.
- **Reset.** Resume preserves the encounter. A fresh `Engine.play` resets state, audio effects, graphics, combat, pickups, player and enemies. Reset new transient fields with their owners. Reuse hidden projectiles and drops. `EnemyMesh.reset` reparents severed joints. Register bus handlers in constructors once.

## Verify a patch

Run `bun install` on a fresh checkout. Run `bun run typecheck` and `bun run build` separately. [package.json](../package.json) lists scripts, [tsconfig.json](../tsconfig.json) enforces strict checks and [vite.config.ts](../vite.config.ts) configures bundling. Keep art and audio procedural.

Run `bun test` for [supply generation checks](../tests/Supplies.test.ts). Use `bun run dev` for browser checks or `bun run preview` after building. Check the console while exercising the affected path.

- **Suit or UI** — inspect the title, open a submenu, start, aim, rotate, fire and reload. Check the spine after damage.
- **Simulation** — shoot one green-latched case and stomp another. Check for one stationary drop each, then collect via E or proximity. Test both cast bindings and Q or Space for rotation. Confirm a five-second slowdown, sever a leg, stomp the crawler twice and check for exactly one drop.
- **Lifecycle** — pause mid-Stasis and resume. Test restarts after death and victory. Confirm all generated cases return to their original positions with matching boxes and ray targets, no drops or active shots, two charges, 100 HP, 10 loaded rounds and 12 spare. Check normal enemy speed, limbs, pointer lock, camera and locked door.
