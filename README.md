# Hullbreach

**v0.3 · Third-person survival horror · ASV Meridian, Deck 07**

The airlock is sealed. Three creatures stand between you and the exit. Your brightest light draws them closer, and opening your inventory gives them time to catch up.

![A creature closes in behind the translucent inventory while the player looks at a Med Pack](docs/screenshots/live-inventory.jpg)

*Look through the two empty slots beside the Med Pack. The creature can reach you while you're deciding what to use.*

[Play locally](#play-locally) · [Controls](#controls) · [A run through Deck 07](#a-run-through-deck-07) · [Screenshots](docs/screenshots/) · [Project map](.routing/README.md)

## Play locally

Use [Bun](https://bun.sh/), a desktop browser with WebGL 2, a keyboard and a mouse. From the project root run

```sh
bun install
bun run dev
```

Open the local address Vite prints and select **Start Game**. Clear all three creatures, then walk into the illuminated airlock. For your first run, look left by the first cargo stack. The small case with a green latch holds six spare rounds.

| Start screen | Mission briefing |
| --- | --- |
| ![Hullbreach title screen with the suit projecting the ship insignia](docs/screenshots/title.jpg) | ![Mission briefing in front of the recessed main menu](docs/screenshots/briefing.jpg) |

Move the mouse across the menus to see the layers shift. Select **Back** or press **Esc** to return. Headphones help pick out the metallic footfalls and the first screech over the ship's low hum. The title menu also has an audio toggle.

## Controls

| Action | During play | With the inventory open |
| --- | --- | --- |
| Move | **WASD**, hold **Shift** to sprint | **WASD** or **arrow keys** move the selection |
| Look and aim | Mouse to look, hold **right mouse** to focus the light and show the three-dot sight | The camera frames the projection |
| Fire | **Left mouse**, hold to repeat | — |
| Rotate the cutter | **Q** or **Space** | **Space** uses the selected item |
| Cast Stasis | While aiming, press **C** or **middle mouse** | — |
| Stomp | Face a nearby case, crawler or body and press **F** | — |
| Collect or drop | Walk over a pickup or press **E** nearby | **X** drops the selected item or whole stack |
| Reload or use | **R** reloads | **Enter** or **Space** uses a pack or reloads from Plasma Energy |
| Toggle inventory | **Tab** or **I** | **Tab** or **I** |
| Escape | Pause and release the mouse | Close the projection |

**To pause while browsing**, close the inventory first, then press **Esc**. Tab and I keep the mouse locked. If your browser releases it on Escape, click the game to request lock again. The system's reduced motion preference disables menu parallax, camera recoil and impact shake.

<details>
<summary>See the controls and pause screens</summary>

| Controls | Paused during Stasis |
| --- | --- |
| ![In-game keyboard and mouse bindings](docs/screenshots/controls.jpg) | ![Pause menu with the slowed creature still visible behind it](docs/screenshots/pause.jpg) |

</details>

## A run through Deck 07

### How far do you want to see?

The first stretch teaches the lighting rule. Rust-coloured strips pick out the walls, but the fog swallows the space between stacks. The wide beam reaches **8 metres**. Raise the cutter and the beam narrows, reaching **26 metres**. The three dots tell you where the shot will land.

| Walking into the cargo passage | Looking down the focused beam |
| --- | --- |
| ![Wide flashlight lighting the deck near the suit and the first cargo stacks](docs/screenshots/deck-07.jpg) | ![A creature in the focused light with three vertical laser dots across its chest](docs/screenshots/focus.jpg) |

Keep the bright centre on an exposed creature for about a third of a second and it starts hunting you. Lowering the cutter won't shake it off. Cargo blocks the beam, but getting too close or landing a hit can also wake a creature. A short look can tell you which side of a stack is clear. A long look can start the fight.

### Spend a cell or spend a round

The **Plasma Cutter** starts with 10 rounds loaded and 12 in reserve. The two numbers on its casing show both totals. Rotate the barrel a quarter turn to change the line of the shot. Torso hits do reduced damage. Severing a leg forces a crawl, and losing a second limb kills the creature.

| Stasis connects | One leg down |
| --- | --- |
| ![Cyan particles surround a creature slowed by Stasis](docs/screenshots/stasis.jpg) | ![The same creature crawling under a horizontal sight, with another pair of eyes behind the next crate](docs/screenshots/crawler.jpg) |

The semicircle beside the suit's spine holds **two Stasis charges**. Lead the moving target with the slow pulse. A hit slows its movement, attacks and animation to **one-quarter speed for five seconds**. A second hit refreshes that window. Each cell recharges in 22 seconds.

Look just above the crate in the second picture. Another pair of eyes is already visible. A stomp finishes the crawler and saves ammunition, but puts you within reach. You can also stay back, sever a second limb and return to stomp the body for supplies. Each creature gives up loot once.

### What is worth carrying?

Four supply cases sit beside larger cargo stacks. The green latch marks a breakable case. Stomp it up close or spend one round to open it from a distance. You still have to retrieve what falls out.

| Before the shot | After the shot |
| --- | --- |
| ![The sight rests on a low green-latched case beside solid cargo](docs/screenshots/supply-case.jpg) | ![Shattered case panels reveal brass cartridges as a creature approaches from the right](docs/screenshots/case-open.jpg) |

Walk over the item or press **E** within 1.85 metres with a clear path. The pickup goes into storage. A short buzz means the whole pickup won't fit, and it stays on the deck.

| Supply | How to recognise it | What it does |
| --- | --- | --- |
| Plasma Energy | Rack of brass cartridges | Adds 6 reserve rounds. Up to 18 fit in one slot. |
| Med Pack | White case with a green cross | Restores 35 HP, up to 100. |
| Stasis Pack | Battery with two contacts and cyan bands | Restores one charge, up to two. |

<details>
<summary>Inspect the three pickup models beside a supply case</summary>

![Close-up of the cartridge rack, medical kit and battery, with the olive supply case behind them](docs/screenshots/supplies.jpg)

*The three pickups are arranged together here for identification. Each case drops one item.*

</details>

### The inventory costs time

Press **Tab** or **I**. The cutter lowers, its counter dims and the camera swings around the right shoulder. The chest lens projects a **4 × 3** grid into the passage. The helmet follows the selected slot. You can still see movement through the display, but you stand still until it closes.

| Selecting a Med Pack | Checking a Stasis Pack |
| --- | --- |
| ![Pale chest hologram showing a selected Med Pack, ammunition stacks and 64 percent suit integrity](docs/screenshots/inventory.jpg) | ![The visor turns toward a Stasis Pack as a battery cell recharges](docs/screenshots/stasis-pack.jpg) |

The spine on your back changes from cyan to yellow to red as health falls. Open the RIG for an exact percentage. You start with one Med Pack beside the spare rounds. Packs each occupy a slot and stay in storage if the corresponding gauge is full. Ammo tops up partial stacks first. Dropping a stack preserves its exact count.

A reload takes **1.34 seconds**. The cutter draws only what it needs from the reserve stacks when the reload finishes. Holding fire with an empty magazine starts a reload if you have spare rounds. Drop the last stack during a reload and the loaded count stays where it was.

![The view returns over the shoulder after a hit, with a red damage flash and two dark spine segments](docs/screenshots/damage.jpg)

*This is the next moment after the opening screenshot. The hit took 25 HP and closed the inventory automatically.*

### Reaching the airlock

When the third creature falls, listen for the chime and look for the cyan **EXIT** sign. Walk through the centre of the opening to finish the run. **Resume** keeps the encounter intact. **Restart** after either ending restores the original loadout, creatures and cases.

<details>
<summary>See the open airlock and both endings</summary>

![The unlocked airlock with a cyan exit sign and the deck number beyond the threshold](docs/screenshots/airlock.jpg)

| Signal lost | Deck clear |
| --- | --- |
| ![The defeat screen after a close-range attack](docs/screenshots/signal-lost.jpg) | ![The victory screen inside the airlock](docs/screenshots/deck-clear.jpg) |

</details>

## How v0.3 plays

The strongest moment in this build is deciding whether there's time to heal. The glowing spine tells you how badly you're hurt without taking your eyes off the passage. Getting the pack means lowering the cutter and looking away. The short walk back behind a crate suddenly matters.

The single corridor also sets the limit on replay. The three creatures share one body plan, the route stays fixed and the cases return to the same spots. Once you know where the threats are, the challenge shifts to clearing the deck with fewer rounds or getting through without taking a hit. The weapon diamond holds a single cutter and the two key slots are reserved for future use. The [roadmap](ROADMAP.md) covers possible extensions.

## Build and verify

Bun runs Vite and the TypeScript checks. Three.js is the only runtime package. The game builds its meshes, worn surfaces, signs and holograms in code. Web Audio synthesises the hull drone, impacts and interface sounds. The JPEGs in [docs/screenshots](docs/screenshots/) illustrate this guide only. Some captures use staged game states to show equipment and outcomes.

```sh
bun test
bun run typecheck
bun run build
bun run preview
```

The build writes to `dist/`. The renderer adjusts its internal resolution to target 60 fps. Actual frame rate depends on the hardware. See the [agent project map](.routing/README.md) for the frame order, reset rules, source files and browser checks.
