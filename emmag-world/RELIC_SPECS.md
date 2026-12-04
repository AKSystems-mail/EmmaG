# EmmaG — relic spec sheets

Seven relics, one per dream. Read with `CHARACTER.md`: 1 u ≈ 1 small step,
Emma is 2.03 u, an oak is 4.8 u, a rock prop is 0.85 u.

**Where they live in-game:** each floats 1.15 u above a grey stone plinth, inside a
soft glow ball, with a vertical light beam, turning slowly on Y at 0.9 rad/s. The
material is emissive, flat-shaded, single colour. So the score is:

1. **silhouette** — must be recognisable as a black shape at 20 u;
2. **one chunky detail** that survives at 3 u;
3. **colour** — the only thing that reads at 20 u in a bright world.

Everything below the silhouette is wasted work. No textures, no fine lines, no
grain.

## Shared rules for every relic

- Max dimension **1.2 u**. Nothing flat: minimum thickness **0.12 u** (a flat blade
  vanishes when it turns edge-on).
- **≤ 400 triangles.** Built by hand from primitives, not sculpted.
- **Two materials.** The dream colour from the palette below, plus **metallic
  gold** on whatever part would be metal on the real thing: a stem, a rim, a
  band, a hinge, a knot's ends. Gold is never the whole object — it is the
  detail that makes the eye stop. Everything else stays flat and matte.
- Gold recipe that actually reads gold: base `#f2c14e`, metalness **0.55**,
  roughness **0.34**. Full metalness (1.0) needs an environment map to reflect;
  the game has none, so it rendered as dark bronze. Chunk it up too — a 4 px
  stem cannot read as metal at any setting.
- Stands on its own base, origin at the bottom centre, front facing +Z.
- Low-poly toy look, same family as the rest of the world: chunky, faceted,
  slightly handmade. Never ornate.

**Gold has to survive the spin.** A detail on one flat face (an end cap, a rim) disappears from most angles while the relic turns. Put at least one piece of gold that wraps the body — a band, a ring, a collar — so every arc of the spin shows metal.

## Palette (already in the game — do not invent new colours)

| relic | hex | name |
|---|---|---|
| leaf | `#b9ee8a` | young green |
| log | `#d8b27a` | cut wood |
| feather | `#f6e7c8` | cream |
| crystal | `#a8e6ff` | ice blue |
| flat stone | `#c9d4e6` | river slate |
| knot | `#ffd76e` | rope gold |
| little box | `#ffc46b` | warm amber |

---

## 1. The leaf — *"That one was of summer."*
Gate: none, sits by the first camp.

**Silhouette:** one broad leaf, roughly a fat teardrop, widest at 40% of its
length, tapering to a sharp point, with a stub of stem at the base. Curled
lengthwise into a shallow taco so it is not a flat plate.
**Size:** 1.0 long, 0.55 wide, 0.20 deep.
**The one detail:** a raised central rib running the full length, thicker than the
blade is at its edge — it reads as a ridge at any distance.
**Colour:** young green, facets a step darker where it curls.
**No:** fine veins, serrated edges, autumn brown, dew, leaves-in-a-pile.

## 2. The log — *"That one had a river in it."*
Gate: 4 Wood.

**Silhouette:** a short fat cylinder lying on its side, cut flat at both ends,
one end angled. Six flat facets around the bark — a hexagonal prism, not a smooth
tube.
**Size:** 1.1 long, 0.42 across.
**The one detail:** a broken branch stub, 0.18 long, sticking out of the top third
of one side. It breaks the tube shape and reads from across the field.
**Colour:** cut wood, facets a step darker on the shaded side.
**No:** photoreal bark texture, moss, leaves, growth rings drawn as thin lines,
fire, smoke.

## 3. The feather — *"That one was of flying."*
Gate: 3 Bloom.

**Silhouette:** one long slim blade standing on end, quill down the centre, vane
asymmetric — one side fuller than the other — tapering to a fine tip. Slight
sideways curve.
**Size:** 1.2 long, 0.28 wide, 0.14 thick.
**The one detail:** the quill is a raised spine, visibly thicker than the vane,
proud of it on both faces and poking out 0.1 past the base as a bare shaft.
**Colour:** cream, facets a step darker along the quill.
**No:** individual barbs, downy fluff, white-blue, bird attached, handwriting.

## 4. The crystal — *"That one was very loud."*
Gate: 2 Spark.

**Silhouette:** a cluster of three hexagonal prisms, the tallest 40% taller than
the next, all three leaning apart from a common base, each ending in a sharp
six-sided point. Reads as a spike cluster, never a single lump.
**Size:** 0.9 tall, 0.55 across the base.
**The one detail:** crisp hexagonal cross-sections — you can count the flat faces
on each shaft.
**Colour:** ice blue, facets a step darker; the points brightest.
**No:** caustics, sparkles, stars, transparent glass, geodes with a hollow centre,
colour gradient.

## 5. The flat stone — *"That one had a mountain in it."*
Gate: 4 Stone.

**Silhouette:** a wide low disc, seen edge-on a stripe, seen above a plate. Edge is
irregular — seven or eight uneven straight cuts, not a circle. One corner chipped
off at a shallow angle.
**Size:** 1.1 across, 0.24 thick.
**The one detail:** the top face is worn into a shallow bowl, lowest in the middle,
like a plate someone has used for years.
**Colour:** river slate, the bowl slightly darker than the rim.
**No:** pebbles, sand, water, a stack of stones, lichen dots.

## 6. The knot — *"That one was of rain."*
Gate: one question to the giant.

**Silhouette:** a single overhand knot in thick rope, both ends tucked back under,
so the whole thing reads as a ring with one fat diagonal bulge across it.
**Size:** 0.8 across, rope 0.24 thick.
**The one detail:** rope twist shown as four or five flat blocks stacked along the
cord — chunky facets, not a spiral drawn with lines.
**Colour:** rope gold, facets a step darker in the two places the cord crosses
itself.
**No:** frayed ends, several knots, a bow, a noose, rope burns, a hand.

## 7. The little box — *"That one was of you, little one."*
Gate: appears beside the giant only once six dreams are home.

**Silhouette:** a small lidded box, roughly a cube, lid slightly wider than the
base so there is a visible lip all the way round. One straight seam where the lid
meets the base.
**Size:** 0.6 cube, lid lip 0.06 proud.
**The one detail:** a single small notch cut out of the lid edge, a thumb's width,
as the catch. Nothing else on it.
**Colour:** warm amber, the lip and its shadow a step darker.
**No:** hinges, padlocks, keys, ornament, carved patterns, an open lid, anything
inside.

---

## Build notes (mine, not Gemini's)

- `public/models/relic_<name>.glb`, metres = world units, Y up, origin at base
  centre, front +Z, max 400 tris, flat shading baked in (`shade_flat()`), one
  material with `color` + `emissive` set from `DREAMS[i].col`, no textures.
- Blender 5.2.3 headless via `~/opt/blender-5.2.3-linux-x64` (see
  `procedural-3d-assets` skill for the export incantation).
- `RELIC_SHAPES[i]` becomes a swap-in like the world's `swapGeo()`: primitive
  first, GLB replaces it when loaded, so the ring is never empty on a slow load.
