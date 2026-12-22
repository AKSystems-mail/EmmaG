# The portal world — Phase 2 (scope settled, gaps flagged)

Written 2026-12-05, after the 7 relics shipped and the portal opened.
Companion to `docs/puzzles-and-voxel-path.md` (2026-12-03, three reviewed passes). Where
that doc priced a vague "blocky world", this one settles what it is.

Concept, from A.K.:

> The stone giant built the portal world while sleeping, then came back to rest. The 7 relics
> are remnants from the different parts of the portal world he built. The portal world is an
> island with 7 themed sections based on the 7 relics. The starting point is overgrown and
> areas need to be cleared away to progress. Clear, gather, build a tool or something useful,
> repeat.

---

## 0. Prompt framework: what already exists

Searched for an existing "voxel world" prompt series aimed at DeepSeek. There isn't one.
What does exist, and what each is worth:

- **bridgebench — "Build a Complete Minecraft-Style Voxel Sandbox Game"** (79 lines, 5.6k chars).
  A one-shot mega-prompt: ROLE / OBJECTIVE / TECH STACK & CONSTRAINTS / CORE SYSTEMS / then
  chunks, ECS, mobs, nether, achievements, redstone. Aimed at an agentic coder building a
  desktop MC clone. **Steal the shape, not the scope** — its numbered "CORE SYSTEMS" list with
  per-system acceptance detail is the part that makes an LLM produce a buildable spec instead
  of a mood board.
- **This repo's own path doc** (`puzzles-and-voxel-path.md`) — already reviewed by
  Gemini and Claude, and it settles the questions a prompt cannot: instance-vs-mesh, touch
  editing being the real cost, spike-before-build, stop rules.
- **This repo's working rhythm**, which no public prompt knows: one module, a `__w` debug API,
  screenshot verification, and a second pass by a different model family before merge.

So the adaptation is: take bridgebench's system-list skeleton, cut it to one game at a time,
and **chain it** — one prompt per shippable slice, each with an explicit file list, explicit
non-goals and a runnable acceptance check. DeepSeek needs the "DON'T" section; left open it
invents an ECS, a texture atlas pipeline and a save server. The chain is §5.

---

## 1. The island, settled

One island, one save, one codebase, entered through the portal.

**Size and cost.** 96 × 96 blocks, y 0–15 (8 solid layers + surface relief, 4 m of air above the
highest hill). 1 block = 1 m, so the island is ~1.5 minutes across at Emma's walk speed.

- 9,216 columns, 36 chunks of 16 × 16.
- **Merged geometry per chunk, rebuilt on edit — not instancing, no greedy meshing.** The world
  already builds merged chunk geometry for props (`refreshChunks`); one merged mesh per voxel
  chunk is the same trick, ~1 ms to rebuild a chunk after a break, one draw call per chunk.
  `ponytail:` at 36 chunks this is fine; greedy meshing is the upgrade if the island ever
  triples.
- Budget: **≤ 250k triangles, ≤ 40 draw calls, ≥ 30 fps on the tablet.** The spike measures it
  before anything else is built.

**Shape.** A round-ish island: sea around the rim, a **hub** at the centre (24 × 24 of flat
grass with the return portal), and **seven sections** as 28 × 28 pads around it at radius ~34,
joined by paths. The gaps between sections are filled with **bramble** — that is the overgrowth,
and it is also the wall that gates a section until its neighbour is cleared.

**The seven sections**, one per relic, each with one material and one thing to build:

- **Grove** (leaf) — vines and bramble over everything; cleared by hand. Pays **logs**.
- **Timber** (log) — standing trunks, needs the axe from the grove. Pays **planks**.
- **Quarry** (flat stone) — a stepped pit, needs the pickaxe (planks + logs). Pays **stone**.
- **Cave** (crystal) — dark, needs a **lantern** (stone + planks). Pays **crystal**.
- **Crossing** (knot) — water channels; needs **rope bridges** (planks + crystal light). Pays nothing but access.
- **Sky** (feather) — a floating shelf over the crossing, needs **ladders** (planks + logs). Pays nothing but access.
- **Workshop** (little box) — flat ground, a chest block, free building. The island's home base.

The loop per section, always the same: **clear the bramble → gather the material → craft the one
thing that opens the next section.** No timers, no health, no hunger, nothing that can be lost.

**Blocks.** Twelve, one registry, and the seven themes are the *same twelve recoloured*:

`grass · dirt · stone · sand · water · log · leaves · planks · bramble · crystal · brick · air`

Per-section tint palettes come from the relic colours already in `DREAMS[].col`, so the
sections read as the same island in seven moods rather than seven games.

**Controls (the real risk, per the earlier doc).** Drag to look, tap a block to break it (300 ms
press, with the target outlined), tap an empty face to place the held block, a mode switch for
"look only" so a child panning the camera never digs. Undo the last 20 edits. No tool requiring
precision smaller than a fingertip.

**Save.** `save.isle = { edits: { "x,y,z": blockId }, cleared: [..], tools: [..], held: id }`,
one sparse diff capped at 6,000 edits (**73 KB measured**, 12.4 bytes per edit) — anything past
the cap stops recording new places and says so in plain English. Unedited island = regenerated from the seed, so a fresh
save costs nothing. **Local storage only:** no server, no account, no export button, no sync —
one tablet, one save, the same document the overworld already uses.

**Sky and clock.** The island runs off the *same* day/night cycle as the overworld — same sun,
same hour, same colours — so stepping through the portal never resets the time of day. Two
adjustments, both cheap: night on the island is moonlit blue lifted to ~30 % rather than black
(a child should still be able to build at 8 pm), and the cave section is roofed, so the lantern
still matters even at noon. No separate cycle, no time skip on entry.

**The portal is two-way.** Walk back through and you are standing in the Dream Ring; `save.isle.visited`
keeps both sides in sync. Same character, same HUD, same save document.

---

## 2. What is deliberately not in it

No mobs, no survival, no hunger, no crafting grid (tools are unlocks, not recipes to solve), no
*separate* day/night (it shares the overworld's, see §1), no inventory grid (a six-slot block palette), no
multiplayer, no infinite world, no caves-with-ores beyond the crystal cave, no creative mode.

Every one of those is in the bridgebench prompt and none of them is why a 7-year-old would walk
through the portal.

---

## 3. Decisions I defaulted (say which to flip)

1. **Free exploration inside a section, ordered unlocking between sections.** Bramble walls do
   the gating; nothing tells her "section 3 of 7".
2. **Seven sections from the start, built in one pass** — not two sections then more later. The
   island is one procedural builder; sections are palette + contents, so the marginal cost of
   the 6th and 7th is small once the builder exists.
3. **Tools are found, not crafted from a menu.** Clearing a section hands her the tool with a
   one-line toast, the same way dreams are handed over.
4. **Breaking is free and unlimited.** No durability, no resource counters inside the island —
   Wood/Stone/Bloom/Spark stay overworld currency.
5. **The giant does not appear in the portal world.** He is asleep; his voice is text lines on
   arrival and on finishing each section.
6. **No minimap** in the island; the hub is visible from everywhere and the sections are
   colour-coded.

---

## 4. Resolved (A.K., 2026-12-05)

- **G1 — destination or corridor:** both. The workshop is the last section, so clearing the island
  earns the place to build in.
- **G2 — who names the sections:** mine stand. Grove, Timber, Quarry, Cave, Crossing, Sky, Workshop.
- **G3 — what comes back:** nothing. Tools only work on the island; no crystal, no carried
  materials. Keeps the two saves cleanly separate and costs nothing later if that changes.
- **G4 — the portal direction (A.K., 2026-12-06):** a two-way door, always open. She walks to a
  doorway of light on the hub and taps it to go home; coming back lands her on the hub where she
  left. Nothing is lost by leaving, nothing is locked behind her, and the door is built from glow
  blocks so it cannot be broken or paved over. No menu, no "exit" to remember.
- **G5 — the block set (A.K., 2026-12-06):** twelve blocks, ten she can pick up. Crystal and glow
  are fixed scenery ("holding the island together") and refuse every tap. The other ten — grass,
  earth, log, plank, stone, cobble, sand, brick, leaves, bramble — can be broken and placed. Brick
  (id 8) is the workshop floor, so the last section is the giant's own masonry.

## 5. The prompt series (ready to paste)

DeepSeek-tuned: explicit file list, explicit non-goals, one runnable acceptance check per
prompt, and a "do not touch" list so it leaves the working game alone. Run them in order; do not
start the next until the acceptance check passes on the tablet.

### P0 — the spike (throwaway, one afternoon)

```
ROLE: senior three.js engineer. We have a working browser game at emmag-world/ (Vite, three.js,
single module src/main.js ~8k lines). Build a THROWAWAY spike, not a feature: a separate
standalone page at emmag-world/spike.html that does not import main.js.

BUILD: a 32x32 voxel island, 6 block types, merged geometry per 16x16 chunk rebuilt on edit,
one directional light + hemisphere fill, third-person capsule that walks and jumps with AABB
sliding collision against the voxel grid, tap-a-block-to-break on a touch screen.

DO NOT: add models, textures, sounds, menus, saves or a second camera mode. No instancing, no
greedy meshing, no worker.

ACCEPT: on a mid-range Android tablet in Chrome, sustained 30 fps or better with the whole
island in frame, and breaking a block rebuilds its chunk in under 5 ms (measure with
performance.now and print to the page).
```

### P1 — the island module (behind a flag)

```
ROLE: senior three.js engineer. Same repo. Add emmag-world/src/voxel.js exporting
createIsland({ scene, seed, save }) and dispose(). It is imported lazily and NOT called anywhere
yet; main.js gains one import line behind a ?isle flag.

BUILD: the 96x96 island from docs/portal-world.md §1: 12-block registry, seven 28x28 section
pads at radius 34 around a 24x24 hub, bramble between them, sea around the rim. Merged geometry
per chunk, rebuilt on edit. Palette per section from DREAMS[].col. Physics identical to P0.

DO NOT: touch src/main.js beyond the flag and the import. No player character, no HUD, no
editing, no save.

ACCEPT: ?isle shows the island with the camera orbiting on a rail, <=250k triangles and <=40
draw calls (print scene.info.render to the page), and it loads in under 1.5 s on the tablet.
The island adds NO lights and NO sky: it renders through the overworld's sun, hemisphere and fog,
and at hour 22 it is moonlit blue lifted to about 30 % ambient rather than black.
```

### P2 — touch editing and the save slice

```
ROLE: senior three.js engineer. Same repo, same module.

BUILD: drag-to-look, 300 ms press to break, tap a face to place the held block, a look-only
mode switch, undo of the last 20 edits. Every edit writes save.isle.edits["x,y,z"] = id and
persists; cap 6000 edits, then stop recording and show one plain-English line. HUD: six-slot
block palette, the top-left objective line as it exists in main.js.

DO NOT: add crafting, tools, sections, or any new save key.

ACCEPT: break and place 40 blocks, reload, all 40 are still there; undo restores the last 20;
the edit count stops cleanly at the cap on a save seeded to 5999.
```

### P3 — seven sections, one loop

```
ROLE: senior three.js engineer. Same repo.

BUILD: per-section clearing counters (bramble → clear), one material per section, and tools as
handed-over unlocks: grove gives logs, timber gives planks + axe, quarry gives stone + pickaxe,
cave gives crystal + lantern, crossing gives rope bridges, sky gives ladders, workshop gives the
chest. Objective line and toasts in the same voice and format main.js already uses.

DO NOT: add a crafting menu, durability, health, enemies, or a timer.

ACCEPT: a save with every tool unlocked shows every section open; a fresh save cannot reach the
quarry until the pickaxe exists, and the objective line always names the next real action.
```

### P4 — the portal link

```
ROLE: senior three.js engineer. Same repo.

BUILD: walking into the open portal in the Dream Ring enters the island at the hub; walking into
the hub portal returns her to the ring. Same character, camera handoff with no cut, HUD swap,
save.isle.visited. Leaving mid-anything never loses an edit.

DO NOT: change the relic quest, the giant, or any overworld save key.

ACCEPT: enter, break 5 blocks, leave, re-enter — all 5 are still broken and she stands where she
left; ?debug still exposes __w on both sides. Set hour 22, enter, and the island must be the same
night as the clearing she left — no time reset and no second sun.
```

### P5 — polish, then pass 2

```
ROLE: senior three.js engineer. Same repo. One pass, no new systems.

BUILD: the giant's arrival and section-cleared lines, sound hooks reusing sfx.*, the island's
sky/fog matched to the overworld, one "you can always go home" line the first time she opens the
hub portal.

DO NOT: add features. This pass deletes more than it adds.

ACCEPT: no console errors over a 5-minute play, and the whole island + overworld bundle under
1.2 MB gzipped.
```

---

## 6. Stop rules

Carried over from the earlier doc, unchanged because they were the part all three passes agreed on:

- Spike under 30 fps, or touch editing still not working after two days → the island shrinks to
  the hub plus two sections.
- She clears a section in under a minute and moves on without building → sections are too small;
  make them taller, not wider.
- She never opens the portal twice → the problem is the overworld, not the island.
- Every edit she makes is a hole rather than a structure → she wants to dig, not build; lean the
  sections toward tunnels and caves and stop writing building puzzles.

## 7. After the test island (A.K., 2026-12-06)

> The board is `emmag-world/tool/board.py` (stdlib, port 5180) and its state is `docs/board.json`.
> Cards get moved in the same commit as the work, so the board is never a second opinion.

The 96x96 island is a walkthrough, not the shipped one. Settled in conversation:

- **He walks it first.** Nothing is expanded until A.K. has played the whole loop on the lab
  channel and seen how clearing, the seven gates, the door and the day/night hand fit together.
- **Then 10x.** Not before. The size target is the merge gate: the final island must be at least
  ten times the current 96x96x16, and it merges to `main` only after that. (Already in memory.)
  **Done:** `emmag-world/src/isle.js` is now `S = 304`, `H = 16`, `CH = 32` (`NCH = 10`, 100 chunks),
  the same 11.1x area. The walkthrough's layout is scaled by `K = S / 96 = 3.17` rather than retuned:
  hub flat 38-54 m (clear of bramble inside 41 m), pads `padR = 28` at `padDist = 95`, coast 139 m,
  noise wavelengths x3.17, the one-block-step pass 48 deep, gate mouths 21 m wide (~43 blocks a gate,
  up from 14), the door stays human-sized at `cz - 28`. Save cap `ISLE_CAP = 30000` (~370 KB).
  Render: chunk width raised 16 -> 32 so the whole island is 100 meshes, `cull(px, pz, fog.far)`
  hides chunks past the fog every frame (93 of 100 from the hub, 35 from a corner), three's frustum
  cull takes the rest; 264k triangles on the whole island (down from 460k: the buried y=0
  underside is no longer meshed), ~half in view. `isle.js` builds in
  ~0.6 s on a desktop, so `enterIsle()` now runs behind the black fade instead of freezing before it.
  Checks: `tool/isle-check.mjs` (headless layout/gates/edits/cull, canopy/roof collision, dug pit
  across a reload) and `tool/isle-ui-check.mjs` (winter hides the ring and the goal, spring enters
  the island, arrival toast, first-lesson prompt, HUD `0/7 paths open`).
  **What tells her what to do:** nothing on the island is text, so the teaching is three DOM lines:
  on the first visit two toasts (`The island he built while he slept`, then `Seven paths hide under
  the bushes — clear them`), a `Clear the bushes to open this path` prompt and the BREAK button when
  she stands at a shut gate after the first lesson (`Tap a block to clear it`), and `A path is open
  · N/7` when a gate finishes. The HUD shows the nearest section and metres; it no longer says
  `blocked` (the gate is a mouth 21 m wide, not a wall). A scroll, sign, letter or NPC is not built
  and does not exist yet; per-section tools are unbuilt, so there is no tool to point at.
  **Hidden until spring:** `ring.visible` now also requires `PORTAL_SEASON`, so in winter there is no
  ring, no glow, no prompt, not with a dream in hand, and `dreamNext()` returns null so no island goal
  reaches the HUD or the map even with `?portal`.
- **It opens in spring, and in winter it does not exist.** Not a locked door, not a refused
  prompt: `doorOpen` is false all winter, so there is no surface, no light and no prompt at the
  ring. Nothing to explain, nothing to rattle. `?season=winter` reproduces it, `?season=spring`
  and `?debug`/`?portal` open it for testing.
- **It only hides once.** `save.isle.ever` is set the first time she walks through, and from then
  on winter changes nothing: the door is hers. Hiding it a second winter would be taking something
  away, which is the one thing a save must never do.
- **7/7 ends with the giant.** He is asleep in the hub from the first minute; opening all seven
  gates is what wakes him. `giant_lotus.glb` already exists. Options considered and why A won are
  in the transcript: the ending is a face, not a score, and it costs one loader call and a rotation.
- **The chest hinges open in the same moment** (`cache_chest.glb`) so there is something physical
  to touch at the end, not just a line of dialogue.
- **The new stone giant goals land with the 10x build**, hung on the same seven-gate counter the
  island already counts today.
- **She starts clean at Christmas** — a new phone, so no save migration is owed for any of this.
  Goals, play-as-Fluffy and the island all arrive together on a fresh save.
