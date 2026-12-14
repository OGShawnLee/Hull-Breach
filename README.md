# Hullbreach v0.3 · Real-Time Diegetic 3D Inventory

A single-deck, third-person survival horror game built with Bun, Vite, strict TypeScript and Three.js. The ship, suit, creatures, cutter, textures, signage and audio are generated at runtime. No asset downloads are required.

See the [project map](.routing/README.md) for source files, feature entry points and verification steps.

## Play

Use a desktop browser with WebGL 2, a mouse and a keyboard.

```sh
bun install
bun run dev
```

Open the local address printed by Vite and select **Start Game**. Clear the three creatures and reach the illuminated airlock at the far end of Deck 07. Cutting off a leg slows a creature. Sever two appendages to kill it. Torso hits cost more ammunition.

| Action | Control |
| --- | --- |
| Move and look | WASD and mouse |
| Sprint | Hold Shift |
| Aim, focus the flashlight and project the laser | Hold right mouse |
| Fire | Left mouse, hold to repeat |
| Rotate cutter | Q or Space |
| Launch Stasis | Hold right mouse and press C or middle-click |
| Stomp a supply case, crawler or corpse | Face it at close range and press F |
| Collect a supply | Walk over it or press E nearby |
| Reload | R |
| Open or close RIG inventory | Tab or I |
| Move between cargo slots | WASD or arrow keys |
| Use a pack or reload from reserves | Enter or Space |
| Drop the selected item or entire stack | X |
| Dismiss inventory | Escape |
| Pause and release the mouse | Escape |

The wide flashlight covers the next 8 metres. Hold right mouse for a narrow 26-metre beam. Keep the bright centre on an exposed creature for about a third of a second and it will pursue you even after you release aim. Solid cover blocks this response. Getting too close or hitting a creature will also wake it.

Open **Mission Briefing** or **Controls** to see the layered menus. Move the mouse to shift the view and use **Back** or Escape to return. Reduced motion disables menu parallax, camera kick and impact shake.

## RIG inventory

Find cover first. Opening the chest projection keeps you stationary and leaves the ship and creatures running. Damage closes the display immediately. Use Tab or I to keep the mouse locked. Some browsers reserve Escape to release the mouse. In that case the next mouse click requests lock again.

Each run starts with 12 spare rounds and one Med Pack in a 4×3 grid. The left panel shows your equipped cutter and two reserved key slots. The right panel tracks health and Stasis as it recharges.

Plasma Energy fills existing stacks up to 18 rounds before taking another slot. Each pack needs its own slot. If the entire pickup cannot fit, a short buzz sounds and the item stays on the deck. Use a pack when needed or press X to make space. Dropped ammo retains its exact count.

## Survive the deck

The segmented spine shows health. The semicircle next to it holds two Stasis charges. Each takes 22 seconds to recharge. Aim ahead of a moving creature to hit it with the slow cyan projectile. A hit slows movement, attacks and animation to a quarter of normal speed for five seconds. Another hit refreshes the timer.

The cutter displays loaded rounds on the left and your total inventory reserve on the right. Start with 10 loaded. A reload takes 1.34 seconds and transfers only the rounds needed from your stacks when it finishes. Hold fire with an empty magazine to reload automatically while reserves last.

Look beside large cargo stacks for low olive cases with green circular latches. The first is on the left. One plasma hit breaks a case, or you can stomp it to save ammo. Walk over the item on the deck or press E within 1.85 metres. Stomping a crawler finishes it. Each fallen creature can drop one item. At full health or full Stasis, the corresponding pack stays in your inventory for later.

| Supply | Appearance | Effect |
| --- | --- | --- |
| Plasma Energy | Rack of six brass cartridges | +6 reserve rounds |
| Med Pack | White medical kit with a green cross | +35 HP, up to 100 |
| Stasis Pack | Cylindrical battery with cyan bands | +1 charge, up to two |

## Supply density

Set `supplyDensity` in [Level01.ts](src/world/Level01.ts) to the fraction of eligible cargo stacks that get a case. The generator rounds to the nearest whole case. On Deck 07, `0` disables cases, `0.5` gives four and `1` gives eight. Change `supplyDrops` to adjust the repeating contents along the route. Restarts preserve the layout.

## Verify

```sh
bun test
bun run typecheck
bun run build
bun run preview
```

The build writes to `dist/`. Gameplay adjusts the internal render resolution to target 60 fps. The browser viewport and menu text keep their original size. See [ROADMAP.md](ROADMAP.md) for extension points.
