# Hullbreach v0.1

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
| Rotate cutter | Q, Space or middle mouse |
| Reload | R |
| Pause and release the mouse | Escape |

The wide flashlight covers the next 8 metres. Hold right mouse for a narrow 26-metre beam. Keep the bright centre on an exposed creature for about a third of a second and it will pursue you even after you release aim. Solid cover blocks this response. Getting too close or hitting a creature will also wake it.

Open **Mission Briefing** or **Controls** to see the layered menus. Move the mouse to shift the view and use **Back** or Escape to return. The menu respects the reduced motion setting on your device.

The segmented spine indicates health. The counter on the cutter shows the rounds left in the magazine. A reload takes 1.34 seconds. Spare magazines are unlimited for this slice. The controls screen is also available when paused.

## Verify

```sh
bun run typecheck
bun run build
bun run preview
```

The build writes to `dist/`. Gameplay adjusts the internal render resolution to target 60 fps. The browser viewport and menu text keep their original size. See [ROADMAP.md](ROADMAP.md) for extension points.
