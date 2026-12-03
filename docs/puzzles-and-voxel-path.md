# EmmaG 2 — puzzles for a 2nd grader, and the portal

Working notes, 2026-12-03. Emma Grace is 7–8, plays on a tablet.
Everything is priced in "how much of `emmag-world/src/main.js` changes".
Three passes: this doc, a Gemini review, a Claude review. Where they disagreed, the
resolution is written in.

## 1. What is already there to build on

- **`openGate({ head, onPass, plain })`** — the boat quiz. One modal: question, answer, pass or
  fail, and the failing path just re-asks. Good for anything answerable by tapping one of three
  things; not enough for puzzles that happen in the world.
- **`math.js`** — `PLAN[]`, `MAX_LEVEL`, `stepLevel(level, streak, miss, kind)`,
  `makeProblem(level, ctx, rand)`. Difficulty already adapts upward and doesn't punish a miss.
- **World objects with a counter** — the cairn already reads *"Wake the stone · 48m · 0/3 Bloom"*:
  "do N things near this object, then it changes". That is a puzzle chassis in-world.
- **Errands** — 28, seven per friend, each asking for a stat the save already tracks.
- **Traversal verbs** — walk, run, glide, boat, fish, feed a deer, play as Fluffy.
- **Four resources + HUD** — Spark/Bloom/Wood/Stone, so a puzzle can pay out visibly.

Two rules for all of it: no timers, no lost progress. A wrong answer re-asks with different
numbers. At 7 these hold absolutely; a fail state that costs a walk back ends the session.

What a 7-year-old actually enjoys, per both reviews: a loud visible payoff, failing for free and
retrying immediately, a level count she can point at, and something to show a parent. Not
elegance, not transferable reasoning.

## 2. Puzzle types, cheapest first

S = an afternoon, M = a weekend, L = a week+.

**S — 1. Pattern lanterns.** Four lanterns on a path; they light in an order for two seconds at a
distance (red, blue, blue, yellow); she repeats it by walking to each and tapping. Sequencing +
working memory. Reuse: cairn counter, `burst()`, world objects. Levels: 4 → 5 lanterns, then two
colours at once.

**S — 2. Missing-number gate.** `openGate` with a blank: `4 + _ = 9`. Free, and it asks the
inverse operation the current generator never does.

**S — 3. Sort the harvest.** Three baskets, a pile of items: sort by one property (colour, then
size, then "does it float"). Curriculum item, reuses gather nodes and a basket check.

**S — 4. Riddle friend.** A friend asks a riddle, three tappable answers. Zero new systems, and
the cheapest replayable content in the game. Underrated by adults; both reviewers kept it.

**M — 5. Fluffy path-queue.** 4×4 grid, growing to 6×6, a bone and a couple of rocks. A tray of
6–8 big arrow cards in **absolute** screen directions (up/down/left/right — relative turns defeat
7-year-olds), she taps cards, taps Go, Fluffy walks and stops where the plan breaks, the tray stays
so she fixes one card. No deadlock, free reset, optional step button. This is the real planning
puzzle; it also gives Fluffy something to do that isn't following her.

**M — 6. Water pipes.** Rotate three pieces to connect spring → garden. Cause-and-effect chains
and rotation. Reuse: the stream/garden painting already exists.

**M — 7. Hidden objects.** Five things tucked into one camp, a list on the HUD, tap to find.
Content cost only.

**M — 8. Maze with keys.** Hedge maze, three keys, one gate each. Hand-placed set piece.

**M — 9. Build-a-picture mosaic.** A 4×4 target, she places coloured tiles to match. Part-whole
reasoning, and it's a flat modal — no block code needed. Cheapest probe of "does she want to make
things".

**L — 10. Balance scale.** Stones on two pans until level; later a deduce-the-unknown-weight
round. Note: the deduction round is third-grade work, she'll guess-and-check it. Ship the weighing,
hold the algebra.

**L — 11. Word puzzles.** Anagram tiles (`C A T` → tap in order), rhyming pairs, first sounds.
Tap-in-order, not dragging, so the tablet isn't the problem — the word list is. Deferred on cost.

**Dropped — Memory crystals (Simon).** Same skill as pattern lanterns, and it traps her in a
modal. One of the two, and lanterns are in the world.

**Dropped — Sokoban.** Earlier draft called it the best planning puzzle for this age; that was
wrong. One crate on an 8×8 grid has exactly one real deadlock (the corner) and no planning in it,
and d-pad overshoot on a tablet turns it into a control test where a 7-year-old mashes reset
instead of diagnosing. The path-queue (#5) gets the planning without the deadlock.

If only three ship: **pattern lanterns, riddle friend, Fluffy path-queue** — one new system, zero
new systems, one new object-type system.

## 3. The portal

The ask: finish something, walk through a portal, land in a blocky world.

### P1 — voxel island inside EmmaG (three.js, one codebase)

Reference: **vyse12138/minecraft-threejs** — MIT, 583★, TypeScript/three.js, chunked terrain,
block break/place, physics. Last real code commit **Apr 2023**; the Oct 2026 push was docs.
Read it, don't depend on it. The three parts worth stealing: chunk → merged geometry, raycast to a
block face, place/remove a block.

Sizing, corrected: at 48×48 or 64×64 with flat terrain, **instance the exposed blocks and skip
greedy meshing** (they're alternatives; the earlier draft claimed both). The real work isn't the
mesh, it's the things nobody estimates: AABB sliding collision against the voxel grid, chunk
persistence in the save, and tablet touch editing (drag to look, tap to place, hold to break, plus
a mode toggle). Call it **1–2 weeks, not "a few hundred lines"**.

- Win: shared character, HUD, save, offline PWA, one deploy, no licence question.
- Risk: it will look like *our* blocks. Both reviewers say cubes on a texture atlas still read as a
  block world to a 7-year-old, so that's acceptable — but "Minecraft" is also playground currency,
  and if she already plays the real thing, a mob-less island is a twenty-minute toy.

### P2 — Luanti + Mineclonia, in a browser tab

**Luanti** (ex-Minetest): 13,927★, LGPL-2.1, C++ + Lua mods, active Nov 2026. **Mineclonia**: 415★,
closest thing to a Minecraft game on Luanti, active Nov 2026. **luanti-wasm** (paradust7, MIT,
138★) builds Luanti to WebAssembly on Luanti 5.18-dev, commits Dec 2026, with a hosted web build.

- Cost: L, and it's integration, not game design: bundle, asset payload, touch controls, saves.
- Win: a deep real voxel game with survival and crafting done; mods are Lua.
- Risk: unmeasured payload. The 244 MiB figure is Mineclonia's *repo* size, not what ships — measure
  a stripped build first. Against a ~3 MB PWA, anything over ~30 MB on a tablet kills it, and WASM
  memory on tablet Safari is its own question. Saves would live outside EmmaG.

### P3 — actual Minecraft, as a family thing

PaperMC on the home machine, a datapack that builds the portal room, a resource pack for the look.
Zero engine work; all the work is ops (Java, port, backups), and a tablet needs Bedrock plus
GeyserMC to join a Java server — and Bedrock is a paid app. It lives outside EmmaG entirely. Don't
ship the word "Minecraft" or Mojang assets in anything published; that's trademark, separate from
any code licence.

## 4. The path

1. **Week 1** — pattern lanterns (4 → 5) and riddle friend (~12 riddles) as world objects that pay
   Spark/Bloom, no timers. Add a **locked portal ring** that counts solved puzzles. The ring is the
   hook: she can see the portal from day one and can't get in yet.
2. **Week 2** — Fluffy path-queue, six levels, absolute arrows. Watch how often she resets.
3. **Day 14** — throwaway P1 spike on her actual tablet, not shipped: 32×32 island, instanced
   exposed blocks, tap place/break with a mode toggle.
4. **If the spike passes** — lazily loaded voxel module with its own save slice, ~48×48 island, and
   a purpose (Fluffy's house, errand hooks, builds that persist). Without a purpose it's a toy.
5. **Defer** words, mosaic, balance scale, maze, water, hidden objects, and Luanti. Revisit Luanti
   only if she asks for survival *and* a stripped payload measures under ~30 MB.

**Stop rules.** She clears everything in one sitting and doesn't come back → content is being eaten,
go to the portal sooner. Three or more resets/abandons on one level → tune that level, don't add
more levels. Spike under ~30 fps, or touch editing still unfinished after two days → the portal
shrinks or dies. She digs or stacks unprompted → move the spike earlier.

Ordering is the one thing all three passes agreed on: puzzles are the cheaper mistake. Authored
content gets eaten faster than a solo dev writes it, but a second game with no goals in it stalls
the valley she already loves.
