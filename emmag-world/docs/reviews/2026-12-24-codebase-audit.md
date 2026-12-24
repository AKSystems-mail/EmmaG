# Codebase audit — 2026-12-24 (three passes)

Read-only audit of `emmag-world` at `24b44d1` (v377). Every item below was checked against the source
before it was written down; the claims the models got wrong are listed at the bottom so nobody
chases them again. Nothing was changed.

Passes:
1. own static pass (grep: listeners, console, timers, dispose, save, checks) — `isle.check.mjs` finding.
2. `~anthropic/claude-sonnet-latest` (OpenRouter), whole bundle (642 KB), 32k max tokens, reasoning low.
3. `~google/gemini-helium-latest`, same bundle + the verified list, asked for what was missed.

Cost: pass 2 $0.80, pass 3 $0.42. Wall time ~4 min each.

**Status (v378):** items 1–4 fixed, plus `pondExtras` cleanup (part of 3) and the cell-scan reorder (pond before
landmark). Items 5–19 open.

No blockers: nothing crashes or loses the whole save on a realistic path. Two things a 7-year-old hits
in a normal session (double-tap on a right answer, walking while a modal is open) are the top of the list.

## High

1. `src/main.js:4279` — `answer()` on the right branch only adds a class, it does not disable the
   buttons. Two taps inside the 420 ms delay run `answer()` twice: the level steps twice (or `onPass`
   / `interact` / `enterBoat` runs twice, building the stage twice). Wrong answers are already guarded
   by `btn.disabled`. Fix: `gate.done = true` at the top of the right branch. — S
2. `src/main.js:1565` — `endDrag()` checks `drag?.mode === 'stick'` but not `e.pointerId === drag.id`.
   Lifting any other finger (one that pressed a HUD button, which `pointerdown` ignores) zeroes input
   and hides the stick while the stick finger is still down; the walk stops dead. — S
3. `src/main.js:8283-8290` (with `:2280`, `:1704`, cave and friends) — the cell loop only ever visits the
   3×3 around her (max distance ≈ 2.1 R), so the unload thresholds (2.2 R / 2.6 R) never fire. Ponds,
   hills, caves, landmarks and cave lights accumulate for the whole session. Related: `:4842`
   `pondExtras()` adds its group to `scene` and `:2280` only removes `pd.group`, so fixing the
   threshold alone would orphan waterfalls/docks/streams. — S
4. `src/main.js:7695` — the movement lock (`asleep || bigOpen || gate || riding || flying || paint || lab`)
   misses `#namebox`, `#tp` and `#bookpanel`. Typing a camp name with w/a/s/d walks her away behind
   the modal; the teleport list and the Book do not freeze her either. — S

## Medium

5. `src/main.js:1511` — a second world touch flips `drag` to `'pinch'` even while the stick finger is
   held; releasing the pinch finger never restores the stick, so she stops and the stick stays hidden
   until re-press. — S
6. `src/main.js:72` + `:2942` — `persist()` swallows quota errors by design (see the `ponytail:` note at
   `:70`), and 16 JPEG postcards at quality 0.6 can be most of the 5 MB key. When it tips over, every
   future save (position, resources, quests) fails silently. Worth: drop the cap to 8, or on a quota
   throw shift a postcard and retry once. — S
7. `public/sw.js` — nothing is precached and only fetches made after the SW takes control are cached,
   so visit-once-then-offline gives a blank page. Add the shell in `install` (the hashed asset name is the one that changes each build —
   precaching `/` alone is already worth it). — S
8. `public/sw.js` — network-first with no timeout: on a dying connection the page hangs until the
   browser gives up. `Promise.race` with ~4 s then cache is the whole fix. — S
9. `public/sw.js` + `main.js:9207` — `controllerchange` calls `location.reload()` whenever a new SW
   takes control, including mid-play; and `persist()` only runs every 3 s (`:8273`), so up to 3 s of
   play is lost with no `pagehide` flush. — S
10. `src/main.js:2950` — photo mode exits on any `pointerdown` on the canvas, so the drag needed to
    frame a postcard closes the camera instead. Needs a tap-vs-drag test. — S
11. `src/main.js:1509` — the ignore list (`button, #paint, .card, #prompt, #bigmap, #bookpanel, #lab`)
    misses those modals' backdrops (`#gate`, `#tp`, `#namebox`, `#sleep`). A tap on the dim area
    reaches `interact()`; combined with `:4375` (`gateSeen.add('b'+k)` before the question is answered)
    a second backdrop tap boards the boat without answering. A `gate` guard in `interact()` covers
    both. — S
12. `src/main.js:1496` — no `blur` handler: holding a key and alt-tabbing leaves her walking. — 1 line
13. `src/audio.js` — the `AudioContext` is never `resume()`d; after a phone lock, call or app switch it
    stays `suspended` and the game is silent until reload. One `resume()` in `start()`/unlock. — S
14. `src/main.js:8910` — `workModel()` probes with `fetch(HEAD)`, which the SW ignores (GET only), so
    offline the eight finished work models never load and she sees the code-built structures instead.
    Use a GET + `caches.match` or drop the HEAD. — S
15. `src/main.js:3954` / `:3961` — `openMailbox()` sets `days = Math.max(1, ...)`, so `days >= 1` is always true
    and every open pays +1 spark; opening the mailbox 5 times gives 5 sparks and a "0 days" letter. — S
16. `src/main.js:2986` — `save.names` is keyed by camp index (`camp${c.i}`); `packCamp()` (`:1883-1885`) splices camps and
    renumbers `k.i` but not the names, so packing a camp moves other camps' names. — S
17. `src/main.js:1882`, `:7025`, `:5548` — packs dispose geometry only (not material or the memory-wall
    `CanvasTexture`); flocks and cave rooms are removed from the scene with no dispose at all. — S
18. `isle.check.mjs:53` — red: it clears brambles only within ±14 m of a pad centre, but pads are 28 m
    (and no bramble is inside that box), so it throws "clearing one mouth should open exactly one gate".
    `npm test` does not run it, so nobody saw. Either the box or the check is stale — confirm the gates
    still open in the app, then fix the check. — S
19. `src/main.js:7643` (camRay), `:8127` (giant aim), `:8125` (gate `!inCave`) — meadow-only camera logic (CAM_SOLID raycast, giant aim) is not
    gated by `inIsle`; on the island it raycasts against a hidden meadow and can aim at the giant's
    meadow coordinates. Harmless most of the time, wrong when the coordinates coincide. — S

## Low

20. `src/main.js:6337/6357` — `isleTap()` calls `persist()` (full `JSON.stringify`) on every block.
    At `ISLE_CAP` 30,000 edits that is a few ms per tap; cap is a natural place to debounce. — S
21. `src/main.js` tick — 66 `new THREE.Vector3()` sites, several per frame (`:1359` clone, camera
    follow, look-at). GC churn on mobile, no visible defect. — S
22. `src/main.js:4551` — `bd > 7` is unreachable dead code (`bd` starts at 3.1 and decreases; the
    6.5 m branch returns first). The giant-intro toast is still reachable through that branch. — 1 line
23. `src/main.js:3361` — the painting canvas resets on `pointerup` but has no `pointercancel`, so an
    interrupted touch can leave the brush down. — 1 line
24. `src/main.js` resize / `#bigmap` — rotating the device with the big map open leaves the canvas at
    the old size. — S
25. `src/main.js:4279` family: `#gate` has no close button; a cave gate opens by standing near it and
    can't be walked away from. Looks deliberate ("the maths IS the gate") — noted, not a defect.

## Claims checked and dropped (do not re-open)

- "giantMet intro is unreachable" — false, the 6.5 m branch sets `near.kind = 'giant'` and the toast
  block at `:4632` is reachable; only the `bd > 7` line is dead.
- "weather cache persists forever" — `emmaworld.wx` has a 30 minute TTL (`:3993`).
- "`spot()` depends on which ponds are loaded" — the 3×3 load covers the same cells `spot()` uses.
- "enterIsle leaves fishing/mini/glass state on" — those states all require standing still and the
  portal is entered by moving; no reachable path.
- "`makeLandmark` unload threshold" — same dead-unload finding as item 3, not separate.