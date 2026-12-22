# Design review — Gemini Neon — 2026-12-18

**Model:** `google/gemini-4-neon` (OpenRouter, $3/$15 per M) · **Cost:** 157,571 in / 5,747 out = $0.56
**Scope:** design / product — features, extras, elements, game logic. Not a code audit. No code changed.
**Ground truth:** repo `~/dev/EmmaG` @ `main` `02d4c0f`. Payload: design brief, two live screenshots (title + in-world), `emmag-world/src/main.js`, `emmag-world/src/math.js`, `docs/puzzles-and-voxel-path.md`.
Each "wrong now" claim was checked in the repo; corrections are marked.

## VERDICT

Emma Grace's Adventures 2 is a cozy, zero-punishment 3D walking sandbox wrapped around a gentle math-gate loop: *follow the top-left goal → gather 4 resources → answer a math question → wake a stone or finish an errand → repeat*, with detours (ponds, caves, deer, Fluffy, real-time sky/seasons/bedtime). What is genuinely special is how the world feels alive alongside her real life — Atlanta's sun, real seasons, Fluffy curling up at bedtime.

**The single biggest design gap:** almost every reward is *invisible*. Errand gifts are text in a journal, her painting lives in a 2D panel, and waking the giant turns him green. A 7-year-old wants loud, visible trophies she can wear, place, and show her dad.

## CHANGE (up to 6)

1. **Errand gifts → visible world & wearable payoffs** — now: a friend's errand pays a written gift ("a crown of clover") in her Book only ✓. Change: milestone gifts become 3D things she sees — wearable on Emma (clover crown, star headband) or a unique prop on her camp shelf. Smallest: give 4 milestone gifts (one per friend) a real 3D mesh, shelf or head. She feels: "Look Dad, Marlow gave me this crown and I'm wearing it!" — **M**

2. **Math gates: rewards, not tollbooths** — now: stepping into a cave, boarding a rowboat or riding the balloon (earned at 8 woken stones) asks a math question first ✓ (all through `openGate`). Change: keep math on *rewards and unlocks* (waking stones, cave doors/vaults, the giant, a portal) and remove it from *traversal*. Smallest: let her enter caves, row boats, ride balloons freely; keep math on stones, chests, the giant — **S**

3. **The 28-errand wall for "Play as Fluffy"** — now: needs all 28 errands ✓, including `fish ≥ 12` and `math level 6` (3rd-grade; math.js L6) ✓; Fluffy's collar only appears on the shelf at 14 errands ✓. Change: show the collar from day one, lower the unlock to 12–16 errands, cap errand math at Level 3–4. Smallest: collar visible immediately + progress toast, unlock at 12 errands, cap errand math at L4. She feels: a reachable goal in a couple of weeks. — **S**

4. **Camp menu → fewer, bigger choices** — now: Sit at camp opens a 9-item text list (Decorate, Build a birdhouse, Pack up, Name camp, Paint, Look at postcards, Mailbox, Name a star, Ride the balloon) ✓. Change: 4 big kid buttons (Decorate, Paint, Mailbox, Balloon), interact with camp props in 3D where possible. Smallest: trim to 4–5 core actions with icons; move Postcards into her Book only. — **S**

5. **The stone giant's payoff** — now: 3 stirs, then a green tint and one toast ✓ (`GIANT_GREEN`, "The giant is awake. He nods slowly."). Change: a loud physical wake moment and a reason to revisit. Smallest: on waking, a fountain of Sparks + deep chord; tapping him later swoops the camera to his shoulder for a giant's-eye view. — **S**

6. **Plan-doc pushback: defer the voxel portal** — the doc aims at a 48×48 voxel island with tablet touch-editing by Day 14. Neon: building a mini-Minecraft inside one vanilla-JS file is a 2-week sinkhole; a block island without mobs will feel like a 15-minute toy to a kid who plays real Minecraft. Change: keep the **locked portal ring** (a great visual hook) but have it open into a curated, hand-tuned glade built from existing three.js systems (e.g. Fluffy's treehouse island with glowing mushrooms, a permanent camp, a crown/badge). Smallest: ship Week 1 puzzles first; portal counts solved puzzles and unlocks one hand-built scene. — **M** vs L+ for voxels

## ADD (up to 6, ranked by fun-per-effort)

1. **Display her painting on a 3D easel at camp — S.** Now `save.painting` is a canvas only; the toast says "Your painting hangs in the tent" ✓. Put it on an easel by the campfire, textured from `save.painting`. Hooks: paint canvas + camp layout.
2. **Riddle friend (from the plan doc) — S.** Short funny 2nd-grade riddles, 3 tappable answers, payout a Spark/Bloom. Smallest: 15–20 hand-written riddles on the 4 existing friends, as a "Hear a riddle" option. Hooks: `openGate` modal + friends.
3. **Pattern lanterns in the world (from the plan doc) — S.** 4 coloured lanterns along a path light in a sequence; she walks to each and taps to repeat it; fireworks + Sparks. Smallest: one 4-lantern set near the sleeping stone, 5 after a few solves. Hooks: lantern prop, `burst()`, counters.
4. **Dress & bow colour picker at camp — S.** The same 6 paint colours (`PAINT_COLORS` ✓). Smallest: a 6-swatch row recolours Emma's dress/bow materials and saves. Hooks: Emma's toon materials + `save`.
5. **"Tomorrow's Letter" with a raised mailbox flag — S.** ⚠ *Already mostly built:* `openMailbox()` already writes a letter after a day away and pays +1 Spark; the mailbox is a 3D prop ✓. Only the **raised red flag mesh** that lowers once read is new. Hooks: mailbox + `save.giftDay`.
6. **Fluffy path-queue puzzle (from the plan doc) — M.** 4×4 to 6×6 grid, big absolute arrow cards (Up/Down/Left/Right) to guide Fluffy around rocks to a treat; free reset, no deadlock. Smallest: 6 hand-built levels from a "Puzzle Mat" at camp, pays Sparks + badge.

## CUT (up to 4)

1. **"Pack up this camp"** — destructive, zero fun for a 7-year-old, risks deleting a decorated, named camp (5-camp cap ✓). Raise the cap or quietly recycle the oldest undecorated one.
2. **Skipping-stone rest** — `Rest 6s` after every 5th throw (`SKIP_REST = 6000` ✓ — after every fifth, not after five; small correction to Neon's wording). Friction that breaks the retry-for-free vibe.
3. **The 60-entry text Journal tab** — keep Postcards and Badges front and centre; trim Journal to "Today's Adventures" (last 5–6 lines) or drop it. (cap 60 ✓)
4. **4th-grade math in progression** — keep L7–8 in `math.js` (two-digit multiplication, division with remainders, tenths, fractions, area ✓) for when she's older, but never let an errand, badge or unlock depend on passing L4. (Today the highest ask is Nix's math L6 ✓.)

## TOP 3

1. Remove math gates from boats, cave entrances and balloons — instant session-flow upgrade, one evening.
2. Put her painting on a 3D easel at camp + dress/bow colours + visible milestone gifts — loud personal things to show Dad.
3. Ship Pattern Lanterns + Riddle Friend (plan Week 1) and hold the voxel portal until you see how she plays with puzzles.

### What to watch in her actual play
- Does she tap **Switch** on the goal line, or ignore it and wander? → more structured errands vs more sandbox toys.
- What does she call you over to look at? (painting? deer? cave? badge?) → build two more of that.
- How does her face change at a math gate? Leaning in = fun; sighing = it interrupted something she wanted.
- Which Book tab does she open? If only Postcards and Badges, stop writing text rewards and invest in visual trophies.

## Fact-check notes (repo @ 02d4c0f)

- ✓ caves, boats, balloon all go through `openGate`; cave vault box (`'The old box asks one question'`) and cave door (`caveDoorOpen`) gated too; stones charged on pass.
- ✓ `ERR_TOTAL` 28, `ERR_HALF` 14 collar on shelf (`collarTick`), Fluffy button at 28; `ERR` errands ask `fish >= 12` and `math >= 6`; `MAX_LEVEL` 8, L6 3rd grade, L7–8 4th grade.
- ~"12 pond finds": the stat is `fish`, which also counts winter ice crossings (since `31a078f`).
- ✓ camp menu: 9 entries when the balloon is shown; ✓ painting stored as JPEG data URL, 2D canvas only; ✓ camp shelf shows up to 8 identical pale shells for `save.gifts`; ✓ camp cap 5 ("Five camps is plenty.").
- ✓ skip rest: 6 s after every 5th throw, not after the 5th only; ✓ journal cap 60; ✓ `PAINT_COLORS` 6.
- ⚠ ADD #5 is largely already in the game (day-away letter + 1 Spark); only the 3D flag is new.
- Neon's plan-doc claims (48×48 island, Day 14, Week 1 = lanterns + riddle friend) match `docs/puzzles-and-voxel-path.md`.
