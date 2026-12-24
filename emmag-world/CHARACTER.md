# Emma Grace — character sheet

She is `public/models/emma.glb` (3,253 tris, 2.29 m tall, 0.77 × 0.84 m footprint),
loaded at boot in `src/main.js` (`loadEmma`, ~lines 1294–1348). **Not** a skinned
mesh: the glb carries named nodes and the game animates by rotating those nodes
and scaling the legs — the same pivot contract the original primitive build used.
The procedural `emmaPrim` still exists in `src/main.js` as the fallback when the
glb fails to load.

Model source of truth: `~/dev/Blender/emma_braids.py` (headless Blender script:
`blender -b -P emma_braids.py -- <tag>`), which writes the glb. Design target is
the Helium "purple-dress" concept (`~/.hermes/cache/scratch/helium2_emma.jpg`).

## 1. Look

Dark braids tied with pink, falling behind the shoulders from under a pink
headband; the headband crosses the crown and comes down to the ears with a big
pink bow on top. Plain purple A-line dress with a lighter hem trim, white crew
socks, chunky dark shoes with a pale instep strap, medium warm-brown skin, hard
ink outline so she never disappears into the grass.

**Palette** (sRGB, in `emma_braids.py`): skin `#8d5f47` / shade `#744c3a`, dress
`#8b5cc9` / `#7d4fbb`, trim `#b48ce6`, pink `#ff9ed8` / `#e24f9e`, hair
`#221c1a`, shoe `#2b2433`, white `#fdf6ee`.

**Shading & line** — `MeshToonMaterial` with the shared 3-band ramp, ink outline
shell (`outline(root, 1.04, 0x1a1224)`), soft blob shadow under her.

## 2. Rig contract (`src/main.js` depends on these node names)

- `emma` → `head` at (0, 0, 1.80), `chest` at (0, 0, 1.34), `legL`/`legR` at (±0.10, 0, 0.50).
- `armL`/`armR` under the chest: `puff±1` (sleeve socket, handed to the chest at
  0.72 scale), `arm±1` (upper-arm mesh the game re-reads), `hand±1`.
- `main.js` rebuilds each arm as two `CapsuleGeometry` halves that **overlap a
  full radius past the elbow pivot** (cylinder-on-cylinder) — caps that merely
  meet leave a waist and read as two sausage links.
- Legs are one rigid taper, hip 0.095 → knee 0.072 → ankle 0.058. The game only
  rotates the leg at the hip and IK-stretches `scale.y`; **no knee joint**, so the
  taper must stay monotonic or the step reads as a broken leg.
- Everything else under `head`/`chest`/`arm*`/`leg*` is decoration the loader
  passes through untouched — braids, band, bow, socks, straps are free to change.

**Motion model** (`tick()`, dt clamped to 0.05)
- Camera-relative input → `want` vector in world space; movement disabled while asleep, map open, a gate question is up, painting, fishing or the minigame.
- Speed `SPD = 6.4` u/s, eased in at `dt*11` and out at `dt*14`.
- Turn: `atan2(dir.x, dir.z)` tracked at `dt*8`, lean via under-damped spring (90/13, ±0.17 rad); pitch on a second spring (70/11): −0.05 walking, +0.12 in a boat.
- Stride advances with **distance covered**: `walk += moved / STRIDE * 2π`, `STRIDE = 4.7` u → no foot skating; a footstep SFX fires each half cycle.
- Swing amplitude 0.55 rad; legs oppose, arms counter-swing at 0.6×; bob `|sin(walk)| * 0.035 * min(1, vel/4)`.
- One-bone leg IK: each leg's `scale.y` = `((player.y + 0.5) − groundUnderThatFoot) / 0.5`, clamped 0.68–1.2.
- Boat pose: legs rotated −1.5 and hidden, arms −0.95; oars drive `arms[].rotation.x` off `rowPh`.
- Clavicle + elbow groups follow the arms; the rod pins the elbow at a fixed bend.

**Camera** — third-person orbit, yaw/pitch on drag, `camDist` 9.6 default (4–18), pitch rest 0.30 rad; forward raycast pulls the camera to `hit − 0.5` (floor 1.4); the cave re-poses it to 6.6.

**Debug surface** — `window.__w` exposes `gait()` (walk phase, velocity, lean, pitch, leg scales, leg rotation, y), `dist()`, `zoom()`, `look()`, `bed(minutes)`.

## 3. Character in play

- Full name in copy: **Emma Grace**. First grader, the player. Title card: "Emma Grace's Adventures 2".
- Companion: **Fluffy**, a tuxedo cat — black coat, white bib/muzzle/socks, pink collar, verlet tail. Follows at 0.7 forward / 1.0 to her right, trails in a boat, hops.
- Core loop: gather Wood / Stone / Bloom / Spark, wake sleeping stones, cross bridges, fish, skip stones, row, find caves, meet four NPCs (Marlow, Pip, Bramble, Nix).
- She keeps **her Book**: Collection, Journal (dated, capped at 60 entries), Postcards, Badges (10). She can fold a paper boat for 2 Bloom and paint pictures.
- Blocked paths are **math gates**: 2nd-grade add/sub within 20 and 100, skip counting, place value; level 5 is 3rd-grade times tables and rounding. Wrong answers are free and retryable.
- She sleeps at camp 22:30–05:00 local time; `?awake=1` bypasses it.
- Voice: none. All audio is synthesised (`src/audio.js`), no files.

## 4. Gaps worth knowing before you touch her

- Her left/right: `arms[0]`/`legs[0]` are at −x (her right), `arms[1]` at +x (her left, the one that holds the rod).
- No blink, no lip sync, no face rig — a new expression is new geometry in `emma_braids.py`.
- The `emmaPrim` fallback in `src/main.js` still has the old look (helmet hair, pigtails, no socks/shoes detail); it only shows if the glb fails to load.
- `window.__w.scan()` throws (`matrixWorld` of null) — known, unrelated to the character.
- No LOD; do not clone her 50×.

## 5. Build and ship

```
npm test                      # 39,000 arithmetic problems, 9 levels
npm run build
```
Bump `const C = 'emmaworld-vNNN'` in `public/sw.js`, `firebase deploy --only
hosting --project emmaga2`, then curl-verify sw + glb sha. `?debug` is the test
door, `?portal` is the puzzle-lab island.
