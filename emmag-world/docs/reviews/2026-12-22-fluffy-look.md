# Fluffy — look, rig and animation (deep dive, 2026-12-22)

Owner's report: "Fluffy still needs some fine tuning. The visual isn't as polished as previous
versions were and rigging/animation still seems slightly off. These issues aren't huge, maybe just
95% shy."

Everything below is measured from the repo at `main` `80ad3df`, renders of the GLBs in Blender, and
screenshots of the live game.

## What is actually shipped

- `src/main.js:1327` — `const CATFILE = new URLSearchParams(location.search).get('cat') || 'fluffy2'`.
  The **retopo'd scan is the default**; `?cat=fluffy` is the older box model.
- `src/main.js:1371-73` — comment, verbatim: "The scanned tuxedo cat is parked: its legs are fused
  into the belly, so a sit can only swing them and a loaf tears the seam. The fluffy.glb cat with
  the procedural sit/loaf (catDrop + FU.bones below) is the one that reads right in game."
  The default contradicts the comment; the scan the note calls unfixable is what the game runs.
- No baked clips are used. `FU.mix` is never assigned anywhere; the `if (FU.mix) { … }` branch
  (`src/main.js:7832-7862`) is dead code. `public/models/tuxedo.glb` (scan on a 20-bone rig with
  Idle/Walk/Trot/Sit/Loaf clips; `tool/rig.py`, byte-identical to `tool/catbake.py`) is loaded by
  nothing.
- All cat motion is procedural bone offsets on the 25-bone rig: `src/main.js:7863-7920`, plus the
  body drop `catDrop` at 7823 (`0.60 * sin(0.50 * catSit) + 0.205 * catLie`), the spring tail lift
  at 7889-93, and the ear sway at 7905-14.
- Materials: every mesh is converted to `toon({ color: o.material.color.getHex(), side: DoubleSide })`
  (1336). `toon()` is `MeshToonMaterial` with a 3-band ramp, `flatShading`, and a **pink rim** term
  `gl_FragColor.rgb += vec3(1.0, 0.76, 0.92) * rim * 0.95` — so near-black fur reads plum in game.
  That is true for both models and matches the rest of the game's style.

## The three Fluffies that exist

1. **Pre-Nov-22, built from primitives in code** (in `0636e74`, `src/main.js:523-600`): spheres,
   cones, cylinders. INK `0x1d1a24` coat, WHITE `0xfbf7f2` bib + muzzle + socks, **pink nose and
   pink collar torus**, dark brown eyes, 5-point verlet tail with a white tip, legs are four pivots.
   Sit = tilt the body `-0.34 rad` and hide the hind-leg meshes; loaf = hide all legs. Not a rig.
   Removed on Nov 22 when the GLBs landed.
2. **`fluffy.glb`** — 501 tris, 1017+460+8+12 verts, 4 flat materials: `Ink` (0.045), `Fur` (0.945),
   `Eye` (green 0.24/0.60/0.31), `Nose`. 45 cm tall, 25 joints: `root, hips, hindUp/Lo/Paw L+R,
   spine, chest, frontUp/Lo/Paw L+R, neck, head, earL, earR, tail1..5`; no clips, no textures. Angular: long thin legs, very tall cone
   ears, green eyes, white muzzle/bib/socks, short spike tail; no collar. Mesh rest bounds
   x −35.7…34.2.
3. **`fluffy2.glb`** — 2846 tris (1232 + 767 verts), 2 flat materials only: `fur_black` 0.035,
   `fur_white` 0.86. Same 25 bone names, no clips, no textures. A retopo'd Tripo scan: barrel torso,
   stubby thick legs, tiny ears, **no eye or nose geometry at all**, tail not readable from the side;
   the black/white coat is a per-face material pick, so the flanks and rear thigh carry sharp
   star-shaped white shards. Mesh rest bounds x 0…54.8.

## Measured defects

Scan (`fluffy2`, what ships):
- No face. The box cat's `Eye` and `Nose` primitives have no counterpart; the face is a white mask
  with a black zigzag above it.
- Patchwork coat: white shards scattered over flank, shoulder, rear thigh — reads as UV/retopo
  artefact, not fur markings. Asymmetric.
- Proportions read calf/piglet: short columnar legs with no visible joint, blunt muzzle, tiny ears.
- Animation: `CATFILE === 'fluffy2'` ships hacks `stride: 1.55` (box cat: 0.62) and a hanging-rest
  tail (tailLo/tailSpan). Sit: one hind limb splays out of the flank at a broken angle and the rump
  never settles onto the haunch. Loaf: head buries into the ground and the neck collapses.

Box cat (`?cat=fluffy`):
- Clean silhouette, real eyes/nose, readable walk with a good tail.
- Long spindly legs and oversized ears read jackal-ish; sit reads "meerkat" (front legs straight,
  rump high); no pink collar.

Old primitive cat:
- Round, big-headed, matches Emma and the blob critters; collar + pink nose; verlet tail that lags.
- Eyes are near-black on near-black (unreadable in a render); sits by hiding legs.

## Why the scan cannot sit right on this rig (the code's own note)

The 25-bone rig is the box cat's: 3 bones per leg (up, lo, paw), one hips bone, five tail bones.
No haunch bone, no toe, no belly. The procedural sit is five tuned constants written for the box
cat's proportions (`lift = -0.50`, front legs cancel the lift, hind `aUp -1.15 / aLo 1.90 / aPaw
-0.60`, loaf collapses `L.up.scale` to 0.08). On the scan's stubby, belly-fused legs the same
numbers produce the splay and the collapse. `stride: 1.55` is already a fudge for the same fact.

## Options

A. **Flip the default back** — `CATFILE` → `'fluffy'`, drop the fluffy2 stride/tail hacks. One line
   of behaviour; restores the box cat (pre-Nov-22 GLB), not the collar cat. Scan still visible with
   `?cat=fluffy2`.
B. **Restore the pre-Nov-22 primitive cat** (`git show 0636e74`) — round, collar, verlet tail; loses
   the bone rig (sits by hiding legs); it is the version the owner may mean by "previous".
C. **Fix the scan** — add eye/nose geometry, clean the black/white material assignment (connected
   components / majority vote instead of per-face), un-fuse the legs so the procedural sit/loaf can
   work. Headless Blender scripts + render loop. Risk: it still reads as a calf.
D. **Build one new cat** — rounded chibi proportions in the sphere-built style of Emma (large head,
   short legs, visible eyes with a highlight, pink nose + collar, white muzzle/bib/socks, clean
   tuxedo blocking), 4–5 flat materials, and the **same 25 bone names** so `bind()` and the existing
   procedural code keep working (retune the sit/loaf constants to the new legs), 5 tail bones.
   Headless Blender Python + render checks; M.
E. **Author five clips** (Idle/Walk/Trot/Sit/Loaf) in Blender and revive the `FU.mix` branch — the
   only route to hand-keyed gait quality; costs clip loading, rewiring the dead branch, tooling.

`MINE` (pass 1): D is the only path that fixes look and rig together without depending on the
scan's anatomy; A is the one-line stopgap that should ship whatever else is decided. Sit/loaf is
the weak pose on every rig — re-tuning the five constants per model is part of the job, not a bug.
`MINE`: "previous version" is ambiguous (primitive cat vs box cat vs scan); the owner has to pick
from renders. `MINE`: none of this needs the Blender GUI — headless scripts plus renders cover it;
the GUI only matters if the owner wants to sculpt by hand.


## Verified after pass 2 (FK on the real rig)

Replayed the procedural leg formulas (`src/main.js:7868-7881`) in node against `fluffy.glb`'s
skeleton and sampled the paw bone's world position at 8 phases (forward = +X):

- **The knee flex is on the wrong half of the step.** With `k = u > 0.5 ? sin((u-0.5)2π) : 0` the
  front paw is lowest at mid-swing (u 0.25, y 6.50 = rest height, straight leg passing through the
  ground) and the knee folds while the foot is on the ground (u 0.625-0.875, paw y 8.3-11.8).
  With `k = u < 0.5 ? sin(u·2π) : 0` the paw lifts in the swing half and is planted straight at
  u 0.75 (y 6.50). Applies to both GLBs — it is a code bug, not a model problem.
- **Nothing rotates the cat's neck or head** anywhere in `main.js` (only the deer, 6484/6995).
  On a sit the hips get `lift = -0.50` rad, only `frontUp*` cancels it, so she looks ~29° up.
- Not verified: how far the feet slide at walk speed with the 0.62 stride (the paw is not IK'd to
  the ground; the stance half is an arc, not a straight back-line).

## Pass 2 — Claude Sonnet

## 1. Path

**A now, then D. Ranking: A > D > B > C > E.**

The deciding factor is **whether the cat's anatomy fits the pose code you already have**.

- **A:** ship it regardless. Change the default at line 1327; the `stride` override at 1365 is already conditional. Tell the owner it won't bring back the collar.
- **D:** do it as an edit of `fluffy.glb`, not a new build: shorter legs, rounder head, smaller ears, collar.
- **B:** charming, but it needs a second animation path.
- **C:** repairing fused scan topology is poor value.
- **E:** too much new machinery.

## 2. Rig

Keep all 25 names. The code shown depends directly on:

- `hips`
- `frontUp/Lo/Paw` L+R and `hindUp/Lo/Paw` L+R (`bind()` silently drops a leg if any of its three is missing)
- `tail1`–`tail5`
- `earL`, `earR`

Keep `root/spine/chest/neck/head` too. Preserve the **hierarchy and local bone axes**, not just names: legs and tail rotate about local X, tail swish about Z, ears about Y. The front legs must still inherit the hip tilt, because line 7876 cancels it.

**Add no channels.** Model the haunch as mesh weighted to `hindUp`, skip toes, and use the existing `catDrop` for crouch.

## 3. Animation

**The knees appear to bend on the wrong half of the step.** By the code's convention, +X swings a leg back. For `u` from 0 to 0.5, `cos` moves the leg back-to-front (the recovery), but `k` is zero. For `u` from 0.5 to 1, the leg pushes front-to-back (the stance), and that is when it flexes. Assuming `fPh` increases while walking, the cat drags straight legs forward and lifts its planted ones.

1. **Line 7870:** `const k = u < 0.5 ? Math.sin(u * Math.PI * 2) : 0;`
2. **Sit head:** `lift = -0.50` tips the hips about 29°, and nothing in this block counters it at the neck or head. Store `restNeck` and apply `-lift` about X, unless code elsewhere already does. This should reduce the stargazing, meerkat look.

Then check line 7880 in a side render. The hind flex is `-1.4`, while the comment says a hind fold is **hock +x**. It may be a different joint, so verify before flipping it.

## 4. Look

Model it on the **primitive cat**: big round head, short legs, compact body.

Three must-haves:

1. **Clear triangular ears**, medium-large, with pink inners.
2. **Big bright eyes** with a light highlight, set against the black coat.
3. **A long upright tail** with a curl and white tip.

Keep the collar and pink nose as identity details. Also try a weaker pink rim on the cat only, so black and white separate better.

## 5. Verdict

The draft misses the **walk phase error**. It blames the slight wrongness mainly on proportions and sit/loaf constants, and calls the box cat's walk readable without checking swing against stance. This affects every GLB cat, so A alone won't fix it. My finding comes from reading the code, so confirm it with a slow-motion side view.

## TOP 3
1. Fix the knee phase at line 7870 and verify it from the side.
2. Switch the default to `fluffy` now.
3. Restyle that model toward the round collar cat, keeping its rig, then retune sit/loaf and show the owner renders.


## Pass 3 — Gemini Helium (tie-break)

1. **Errors (one clause each)**
- **Pass 1** is wrong that the box cat's walk is readable and sit/loaf is just per-model tuning: it missed both the inverted knee phase and the uncompensated ~29° head pitch during sit.
- **Pass 2** is wrong to spec **D** as an edit of `fluffy.glb`: reshaping 501 angular tris into a round chibi cat is harder in headless Blender than generating fresh primitives on the same skeleton.

2. **Deciding number per option**
- **A**: owner rejects the jackal-ish silhouette / missing collar in one live screenshot.
- **B**: leg-hiding sit/loaf breaks game consistency, or keeping a second animation path costs >1 day.
- **C**: >0 visible flank shards or belly-seam tears remain after one automated Blender cleanup pass.
- **D**: build + bind + retune exceeds 2 focused sessions, or sit/loaf still clips/splays on the 25-bone rig.
- **E**: authoring 5 clips + reviving `FU.mix` takes >5× the effort of the procedural fixes without a decisive side-by-side win over D.

3. **Does the knee-phase bug change Pass 2's ranking?**
- **No: A > D > B > C > E stands.** Because the knee and neck fixes are code-only, they apply to every GLB cat immediately—making **A** a much stronger stopgap and reducing pressure for **E**.

4. **Editing `fluffy.glb` vs. building a new round cat**
- **Building a new round cat (Pass 1) is cheaper** for a solo dev using headless Blender. Parametric spheres/capsules/cones plus copying the 25-bone armature is deterministic Python; pushing low-poly angular tris produces pinched silhouettes and bad normals.
- If you bend `fluffy.glb` toward short, round proportions **without matching rest bone positions**, weights smear across knees/shoulders, `frontUp`'s `-lift` cancellation drifts off the ground plane, and `catDrop` / `aUp`/`aLo` will either float paws or bury the rump.

## ONE PATH
1. `src/main.js:7870` — move knee flex to the swing half: `const k = u < 0.5 ? Math.sin(u * Math.PI * 2) : 0;`.
2. `src/main.js` (cat `bind()` + ~`7876`) — save `restNeck` (and `restHead` if split) on `FU` and counter `lift` with `-lift` about local X during sit to kill the ~29° stargazing pitch.
3. `src/main.js:7880` — check hind flex sign (`-1.4` vs. comment's hock `+x`) in a slow-motion side view; flip only if visually inverted.
4. `src/main.js:1327` — change default `CATFILE` from `'fluffy2'` to `'fluffy'` (ship **A** immediately).
5. Headless Blender — build a new round collar cat (big head, short legs, bright eyes with highlight, pink nose + collar, upright curled tail with white tip) reusing the exact 25 bone names, hierarchy, and local axes (`X` legs/tail, `Z` tail swish, `Y` ears).
6. Retune `catDrop` (`7823`) and sit/loaf constants (`7863–7920`) for the new proportions, then show the owner side/front renders of walk, sit, and loaf.

