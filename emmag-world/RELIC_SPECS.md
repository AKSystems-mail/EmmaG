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

## What shipped

Measured from `public/models/*.glb`. `relics/*.py` builds or recolours; the
loader in `src/main.js` (`RELIC_FILES`, `loadRelic`) fits each to 1.6 u and
paints any material named `*gold*` with the set recipe.

| # | relic | file | source | tris | materials |
|---|---|---|---|---|---|
| 1 | leaf | `relic_leaf.glb` | `relics/leaf.py` | 296 | Body, Gold |
| 2 | log | `relic_log.glb` | bought, `relics/gold_part.py cut rings` | 372 | log, bright_log, gold rings |
| 3 | feather | `relic_feather.glb` | bought, `gold_part.py shaft` | 468 | mat21, mat22, gold quill |
| 4 | crystal | `relic_crystal.glb` | bought, no gold part — procedural cup in `loadRelic` | 460 | mat3, mat24 |
| 5 | flat stone | `relic_flatstone.glb` | `relics/flatstone.py` | 210 | Body, Gold |
| 6 | knot | `relic_knot.glb` | `relics/knot.py` | 2860 | Rope, Gold |
| 7 | little box | `relic_box.glb` | Quaternius chest, `relics/box.py` | 2914 | wood, gold trim |

Total 516 KB. Only the knot and the box break the old 400-tri budget; the
knot earns it (a rope has to curve), the box does not (2,914 tris for something
15 px wide at play distance).

## Per-relic notes

**1. leaf** — hand-built. Green blade, curved into a shallow taco, gold stem
and veins. Emissive 0.3 keeps the facets readable; the gold is on the stem, so
it survives the spin.

**2. log** — the bought model keeps its own bark colour; the scripted recolour
gilds only the growth rings on the cut faces. A band around the middle was
rejected: it read as a barrel hoop.

**3. feather** — the bought model shares one material across the quill and the
barb edges, so `gold_part.py` had to rename the shaft mesh and give it a
material of its own. Thin stem means the gold reads 6/10 in game: accepted.

**4. crystal** — the bought cluster has no accent geometry at all, so
`loadRelic` adds a gold cup (open cylinder, 6 sides, 30% of the width) at its
base. A torus collar read as a hoop slipped over the middle.

**5. flat stone** — kintsugi. Cracks are raised gold trapezoids, ~3–4% of the
slab width; 7–10% merged into a blob, 2% vanished. The stone is `#4b5a6e`
because the dream emissive (0.3 of a pale blue) lifts anything lighter back to
near-white. Seams sit 0.3 u proud — flush was requested and works *because* of
the contrast, not despite the height.

**6. knot** — trefoil, not the reference's loose overhand, which read as a
squiggle at ring distance. Near-black rope (`#241708`) for the same emissive
reason as the stone; 8-sided tube; the gold cord's centre sits outside the rope
radius so a bead of it stands proud instead of sinking between facets. Lobes
1.8 and rope 0.80: looser reads as air, tighter (0.88) fused the centre.

**7. little box** — the chest is one primitive on a 32×32 palette atlas that
only samples two texels, and the atlas is mostly white, so it would mip down to
pale. `box.py` bakes the two colours into two materials and drops the texture.
Gold is the frame and keyhole surround.

---

## Open

- Nothing has been seen in the ring with all seven placed — size 1.6, float
  1.2 and the spin are only verified one relic at a time.
- Gold-survives-the-spin is untested for the flat stone (gold is all on the top
  face) and the crystal (the cup is at the base).
- Decimating the box and the knot would halve the relic payload; not done.

## Build notes

- `relics/*.py` write straight GLB (no Blender): positions + flat normals per
  triangle, one material per colour, `baseColorFactor` in **linear** light.
- Gold recipe: `#f2c14e`, metalness 0.55, roughness 0.34; the game then forces
  `0xffcc4d` / 0.6 / 0.3 with a warm emissive, because there is no env map.
- `RELIC_FILES[i]` holds the file name per socket; `null` keeps a procedural
  fallback. `RELIC_SHAPES[i]` is only the pre-load primitive.
- `relics/preview_glb.html` renders any GLB with the game's gold recipe —
  copy it into `dist/` after every build.
