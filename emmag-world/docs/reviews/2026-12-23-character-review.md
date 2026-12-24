# Emma — character look review, 3 passes (2026-12-23)

Owner: "I now feel like the character is visually the weakest part of the game. Have a detailed look
at what we have right now with 3 passes and show me some examples of what a refined version could be."

Measured on `main` `a62df00` (v364): live screenshots from `npx vite preview` at 4 m and at the
default 9.6 m, the shipped `public/models/emma.glb` dumped, and Blender renders of the same glb.
Nothing in this review is shipped yet; the pass 2/3 changes were tried locally and reverted.

![in-game, three passes](img/2026-12-23-character-ingame.png)

## What is on screen today

- `public/models/emma.glb` — 221,184 B, 34 meshes, 41 nodes, **2,696 triangles**, 8 flat materials,
  0 textures. Built by `~/dev/Blender/emma.py` (Blender 5.2 headless).
- `src/main.js:1294-1348` replaces the primitives with it, wraps every mesh in `toon({ color })`
  and then `outline(root, 1.055, 0xff80ff)` — a **pink** hull, where every other prop in the world
  gets `OUTLINE` `0x1a1224` at 1.06.
- `toon()` (`src/main.js:359-370`) adds a pink fresnel rim (`0.95 * vec3(1.0, 0.76, 0.92)`) to the
  shader. So the character has **two pink effects stacked**: a 5.5% magenta hull and a 0.95 rim.
- Camera `src/main.js:122` fov 58, `camDist 9.6` (`CAM_MIN` 4), `camPitch 0.52` (~30° down). She is
  2.09 m tall, so at the default view she is **~20% of the screen height**, seen from above.
- Colours by relative luminance: hair `#221c1a` 0.013, skin `#5c3a2c` 0.055, shoe `#2b2433` 0.020,
  dress `#8b5cc9` 0.174. Skin-vs-hair contrast is **1.68:1** — the head is one dark mass.

## Pass 1 — what the player actually sees (the problem list)

1. **A pink aura, not an outline.** Two pink layers (shader rim + `0xff80ff` hull) make her read as
   a selected object or a magic effect. The edge is fuzzy, it eats the bow and the hairline, and it
   detaches her from the grass. Cartoon characters are separated by a *contour*, not by glow.
2. **The head is a dark blob.** Hair, skin, eyes, shoes and hair ties all sit in the same 0.01–0.06
   luminance band (skin/hair 1.68:1), so the hair reads as a helmet and the face disappears at 9.6 m.
   Only the dress (0.17) and the bow (0.51) carry any value — the dress is the "character".
3. **Silhouette is a cone with a ball on it.** Skirt hem radius 0.435 m on a 2.09 m figure = 42% of
   her height wide; hem sits at 0.44 m with the top-down 30° camera, so the legs read as pegs and
   the walk barely registers. Head + hair = 30% of her height, shoulders 0.47 m: no shoulder line
   above the skirt, nothing to read as a body shape.
4. **Face is two beads and nothing else** (`CHARACTER.md`: no mouth/nose). Fine as a rule, but with
   no brows, no hairline and no value separation the face is unreadable past ~3 m — the eyes are the
   only signal and they are 6-sided spheres.
5. **The bow — her signature — is 0.1 m octahedra**, ~15% of the head width, sitting on the back of
   the crown; it disappears in the 9.6 m view.
6. **The primitives inside the glb are not the problem; the recipe is.** 2,696 tris is plenty. The
   glb is 8 stacked cones/spheres with no silhouette drawing and colours chosen per part, not per
   value.

`CHARACTER.md` is also stale: it says she "is not a model file, a glTF", points at `src/main.js`
lines 476–537 / 4313–4428, lists old palette hexes and says "all audio is synthesised, no files".

## Pass 2 — the look fix only (2 lines, no model change)

In `src/main.js`: character keeps a thin dark hull (`outline(root, 1.04, OUTLINE)`) and her
materials get `m.userData.rim = false`; the world's pink rim and every other outline are untouched.

- 4 m: the contour now defines hair, arms, hem and bow; colours stay their own colours (the photo
  above, middle column).
- 9.6 m: she is still the easiest object to find in the field — actually easier, because the edge is
  a solid line instead of a haze that competed with the pale grass blotches.
- Cost: 2 changed lines. Risk: none found in the shots; the only visual loss is the glow that made
  her look like a hover-selected object.

## Pass 3 — a refined model (example, not shipped)

`~/dev/Blender/emma_refined.py` → `emma_refined.glb` (2,410 tris, 2.18 m). Keeps the identity: same
skin, purple dress, pink bow, low pigtails, bead eyes — and adds brows, a small smile and blush,
because the face read as a mask without them.

![model turnaround: now vs refined](img/2026-12-23-character-model.png)

- **Face** — bead eyes kept (rounder, 0.056, one catchlight, not two), short brows, tiny nose in
  skin tone, a three-part smile, terracotta blush. Reads friendly at 4 m; blank at 9.6 m, which is
  the intended baseline for a 5-px face.
- **Hair** — same cap + pigtails, but pigtails re-seated higher and outward with pink ties at the
  joints, and a scalloped fringe (3 flattened spheres) so the hairline is a shape, not a seam.
- **Bow** — two rounded loops + knot, 0.17 m wide, on the crown. It reads as her signature at 9.6 m.
- **Dress** — hem raised 0.44 → 0.56 m so knees and socks are visible from the top-down camera;
  pink sash at the waist, lilac band at the hem, two tiers instead of three; puff sleeves tucked
  into the shoulders so they read as cloth.
- **Legs** — white socks + rounded toe boxes; this is what makes the walk read at gameplay distance.
- **Neck** — head raised 4 cm so there is a neck gap and a neckline between chin and collar.

What the pass 3 shots show: at 4 m she reads as a small girl in a purple dress with a pink bow;
legs are visible and the walk reads; nothing is broken or clipping. At 9.6 m the change is smaller
but the bow, the hem trim and the socks still separate the silhouette from the grass.

## Skipped (deliberately)

- The braids-and-pink-streaks redesign from `assets/images/emma_character_transparent.png` — that
  reference is a different girl (braids, striped tee); it is a design direction, not a refinement.
- Animation/pose work (walk is a pivot with 0.6× arm counter-swing; legs are IK-scaled).
- LOD, textures, face swaps, a custom outline shader, particle sparkles.

## Outcome

Pass 2 shipped in v365 (owner picked it over holding): ink outline at 1.04 + `rim = false` on her
materials, both the glb path and the primitive fallback. Pass 3 (refined model) was held; the owner
wants the braids-and-pink-streaks direction from the reference kept and the purple dress kept.

## Open questions for the owner

1. Purple dress + pink bow stays, or move her toward the braids / pink-streak reference?
2. Ink outline and no pink rim for her — keep the pink rim at a lower strength instead, or drop it
   as in the middle column?
3. Ship pass 2 alone first (2 lines), or hold and ship pass 2 + pass 3 together?
