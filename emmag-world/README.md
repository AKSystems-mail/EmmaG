# Emma Grace's World (web game)

Standalone three.js/Vite game, deployed to https://emmaga2.web.app (Firebase project `emmaga2`).
Kept in this subfolder as a backup; it is not part of the Flutter app at the repo root.

```sh
npm install
npm run dev      # local
npm test         # math self-check
npm run build && firebase deploy --only hosting
```

## Great works: the six far sites

Six fixed sites run north along one road, ~350 m apart, built in order (a site stays a
signpost until the one before it is finished). Each site is three build stages; the shape
grows as it is built and `models/works/<id>.glb` can replace the finished art.

| order | id | name |
|---|---|---|
| 1 | `lighthouse` | The Old Lighthouse |
| 2 | `windmill` | The Windmill |
| 3 | `belltower` | The Bell Tower |
| 4 | `clocktower` | The Clock Tower |
| 5 | `lookout` | The Lookout Tree |
| 6 | `chair` | The Giant's Chair |

**Replacing the finished art:** drop one `.glb` per structure in
`public/models/works/` named after its id (e.g. `public/models/works/lighthouse.glb`).
It is loaded only once that site's third stage is finished; it is scaled to the height of
the code-built structure, grounded at y=0, flat-colour baked (vertex colours are kept if
the GLB already has them) and its silhouette on the horizon is rebuilt from it. No file =
the code-built shape stands. `.relics/preview_glb.html` (in the `puzzle-lab` branch) is a
quick drag-and-drop viewer for checking a file before dropping it in.

Shipped models: `lighthouse`, `windmill`, `belltower`, `lookout`, `chair` (the treehouse is
sunk 20% of its height so its island base reads as a hill; the throne file faces −x, so it is
turned 90° to face +z, the way the road comes up; its 24 2K PNG maps are resized to 1024
WebP, 85 MB → 2.9 MB). `clocktower` is still code-built. Textured models keep their own materials; flat-colour ones are baked to one
mesh. The collision circle comes from how wide the model is near its foot (max 13 m). Tapping Look on a finished work lifts the camera to its top for five seconds; the lighthouse lantern glows and a two-armed beacon sweeps every night (and for a few seconds by day on Look), with a matching beacon on its far silhouette. Model-load swaps keep only the lighthouse light rig; the windmill's rotor and the belltower's bell are split out of the baked model (`src/spin.js`, rules checked by `tool/spin-check.mjs`): the sails turn about the hub like the code-built ones, and the bell swings about its crown — a slow idle sway, with a wider swing for a few seconds when Look rings it.

**Site clearing and the pile:** each site is picked with the stone giant's kind of clearing —
flat dry ground, no pond, stream (the pond's outlet counts), cave, hill foot, sleeping stone,
the giant or another site within 26 m (it asks for 48 m of dry water clearance first, settles
for 34, then 26, searching rings up to 110 m from the nominal spot), and no trees, rocks,
bushes or crystals inside the ring. A finished work's camp moves with its site. Beside the
signpost sits a pile of boards and bricks, the same heap at every site, built from
`models/works/planks.glb` and `models/works/bricks.glb`; it is scaled to 74% after stage 1 and
50% after stage 2 and hidden when the work is finished. `__w.workDbg()` (debug builds) prints
each site's gap to pond, stream, cave, hill, stone and giant.
