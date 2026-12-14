# Hullbreach

**v0.5 · Third-person survival horror · ASV Meridian, Deck 07**

How many sectors can you cross before the ship catches up? Follow the exposed hull rim, climb above the cargo stacks and pick your way across the ship’s reactor shaft. Each run rearranges rooms, supplies and emergencies on an endless deck. Your brightest light draws them closer, and opening your inventory gives them time to catch up.

![A creature closes in behind the translucent inventory while the player looks at a Med Pack](docs/screenshots/live-inventory.jpg)

*Look through the two empty slots beside the Med Pack. The creature can reach you while you're deciding what to use.*

[Play locally](#play-locally) · [Controls](#controls) · [A run through Deck 07](#a-run-through-deck-07) · [Screenshots](docs/screenshots/) · [Project map](.routing/README.md)

## Play locally

Use [Bun](https://bun.sh/), a desktop browser with WebGL 2, a keyboard and a mouse. From the project root run

```sh
bun install
bun run dev
```

Open the local address Vite prints and select **Start Game**. Follow the passage toward the numbered bulkhead. Cyan means you can cross. An amber door names the remaining lock. For your first run, look left by the first cargo stack. The small case with a green latch holds six spare rounds.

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
| Operate a console | **E** near a cyan screen | — |
| Open bulkhead | Approach a cyan door or press **E** within 4.4 metres | — |
| Collect or drop | Walk over a pickup or press **E** nearby | **X** drops the selected item or whole stack |
| Rest in the arboretum | Press **E** in front of a bench to sit facing the tree | Press **E** again to stand. Time keeps passing. |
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

Engineering is your first chance to test the light. Rust-coloured strips pick out the walls, but the fog swallows the space between stacks. The wide beam reaches **8 metres**. Raise the cutter and the beam narrows, reaching **26 metres**. The three dots tell you where the shot will land.

| Entering engineering | Looking down the focused beam |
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

Look beside stacks, pillars and partitions for supply cases. The green latch marks a breakable case. Stomp it up close or spend one round to open it from a distance. You still have to retrieve what falls out.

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

### Crossing a bulkhead

Every sector ends at a sliding door. The stencil matches the **DECK 07 · SEC XX** readout on your suit projection. If the door reads **QUARANTINE** and you hear a klaxon, the sector is under **quarantine**. Hunt down the remaining creatures in that room. Cargo has a second lock at the balcony console. A chime and cyan lights signal that all locks have released.

| Quarantine | Clear to cross |
| --- | --- |
| ![Amber warning strips and the quarantine sign at the end of sector two](docs/screenshots/quarantine.jpg) | ![Cyan door lights and the E prompt after the last kill](docs/screenshots/bulkhead.jpg) |

Opening a door exposes you to the next room. Finish crossing and the rear seal closes for good. Anything left on the deck stays behind. A sector counts as cleared at that seal, even if you slipped past a patrol. Your health, Stasis, magazine and pack carry forward.

![The suit projection in a quiet maintenance junction showing Deck 07 and sector 04](docs/screenshots/sector-inventory.jpg)

### Engineering systems

The first passage opens onto the ship’s core. Look beyond the waist-high rail for stacked service galleries and the lights of distant towers. **E** at the rim terminal restores work lighting. The rails keep you on deck while you look down.

![A cyan rim lighting console beside the open hull](docs/screenshots/core-rim.jpg)

**Cargo bay.** Take the short ramp up from the bulkhead. Follow the cyan floor arrows to **EXIT CONTROL** on the 2.4 m balcony and press **E**. Find the second ramp between the handrails. It descends to the warehouse floor. Creatures can follow you up both ramps.

| Exit control | Lower floor |
| --- | --- |
| ![The raised booth and the release terminal on the balcony](docs/screenshots/balcony.jpg) | ![An elevated view down the cargo ramp toward the lower stacks](docs/screenshots/warehouse.jpg) |

**Pharmacy and maintenance.** Look through the broken ward window for a yellow fuse. Shoot the fuse with the cutter to raise the nearby pharmacy hatch. In maintenance, press **E** at the service hatch console. Both branches hold extra supplies. Neither is required to leave the sector.

| Observation ward | Pharmacy relay |
| --- | --- |
| ![Surgical beds and articulated lamp arms in an illuminated ward](docs/screenshots/ward.jpg) | ![Aiming through the broken observation window at the fuse](docs/screenshots/fuse.jpg) |

**Reactor walkway.** The grated path passes a rotating turbine over an 18 m drop. An energized arc gate costs 40 HP per contact. Aim into the arcs and press **C** or **middle mouse**. When the gate turns cyan, sprint through. The mechanism runs at one-quarter speed for five seconds and the arcs retract overhead. An empty cell takes 22 seconds to recharge.

| Energized | Under Stasis |
| --- | --- |
| ![Orange arcs across the grated catwalk](docs/screenshots/arc.jpg) | ![Cyan lights and particles around the clear crossing](docs/screenshots/arc-slow.jpg) |

### Replay a route

The pause and **Signal Lost** screens show the run seed. To retrace a route, append `?seed=8` to the local URL, or substitute your own seed, then load the page and start. **Restart** or **Enter** after death always rolls a fresh seed. The layout and encounters repeat for a given seed. Your timing still determines when creatures wake up.

On seed **8**, these are the first five sectors. On other runs, a room can draw a different emergency.

| Sector | Room | What to expect on this seed |
| --- | --- | --- |
| 01 | Engineering corridor | Patrol along the open core rim. Try the lighting console on the right. |
| 02 | Cargo bay | Quarantine. Use the right-hand balcony console and clear the room. |
| 03 | Med ward | Blackout. The pharmacy window is on the right. |
| 04 | Maintenance junction | A breathing room. Open the left service hatch and take time to reload and heal. |
| 05 | Reactor walkway | Hull stress. Save a Stasis charge for the gate. |

| Cargo bay | Blacked-out ward |
| --- | --- |
| ![Stacked containers with supply cases along the central lane](docs/screenshots/cargo-bay.jpg) | ![A stalker emerges in the darkened ward](docs/screenshots/blackout.jpg) |
| **Maintenance junction** | **Reactor walkway** |
| ![An open service hatch reveals a bonus case](docs/screenshots/alcove.jpg) | ![A turbine turns beside the suspended walkway](docs/screenshots/reactor.jpg) |

![The end of a run showing sectors cleared, creatures eliminated and the seed](docs/screenshots/signal-lost.jpg)

## How v0.5 plays

The strongest moment in this build is deciding whether there's time to heal. The glowing spine tells you how badly you're hurt without taking your eyes off the passage. Getting the pack means lowering the cutter and looking away. The short walk back behind a crate suddenly matters.

An open door gives you a useful choice. You can sprint through and leave a creature behind, or spend time and ammunition for a chance to salvage its drop. Later sectors bring faster creatures and fewer cases. After two consecutive emergencies the next sector gives you time to recover. Even a slower run gets a quiet sector at least once in every five.

The rooms share a central route and a single enemy type. The weapon diamond holds a single cutter and the two key slots are reserved for future use. The [roadmap](ROADMAP.md) covers possible extensions.

## Build and verify

Bun runs Vite and the TypeScript checks. Three.js is the only runtime package. The game builds its meshes, worn surfaces, signs and holograms in code. Web Audio synthesises the hull drone, impacts and interface sounds. The JPEGs in [docs/screenshots](docs/screenshots/) illustrate this guide only. Some close-ups are from earlier versions or staged game states. The walkthrough uses seed 8, with seed 13 for the illuminated ward.

```sh
bun test
bun run typecheck
bun run build
bun run preview
```

The build writes to `dist/`. The renderer adjusts its internal resolution to target 60 fps. Actual frame rate depends on the hardware. See the [agent project map](.routing/README.md) for the frame order, reset rules, source files and browser checks.
