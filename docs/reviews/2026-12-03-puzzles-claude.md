1. **Puzzles first.** Both reviews agree on the order, so the tiebreak is the trigger. Gemini's trigger (build the portal only if she ignores or exhausts the puzzles) is too narrow, because a 7-year-old who wants a block world will ask regardless. The doc's "ship three, watch, decide" is vague. My rule is to timebox puzzles to two weeks and show the portal as a locked ring that the puzzle arc opens.

   The risk going puzzles-first is that authored content is eaten faster than a solo dev writes it. Three puzzles can be one evening, and the portal ask then arrives with nothing queued. The risk going portal-first is a second game's rendering, collision and touch editing, twenty minutes of novelty without goals, and a valley that stalls. Puzzles are the cheaper mistake.

2. **Mostly survives.** Gemini is right to cut #5, which duplicates lanterns. It is wrong on #11, because the doc says tap-in-order, not dragging, so defer it for cost, not staleness. It is also wrong on #12, because a 4×4 colour grid is a flat modal that needs no block code and is the cheapest probe of whether she wants to make things. The Fluffy queue addition is good, but "reuses Fluffy play" is overstated. It needs a grid agent and a card tray, so it is M, not S.

   A 7-year-old loves a loud, visible payoff, failing for free and retrying fast, a level ladder she can count, and something to show a parent. Adults assume elegance and transferable reasoning. The balance-scale "deduce the unknown weight" is third-grade work she'll guess-and-check. Riddles and hidden objects are underrated.

3. **Half right.** The PSPACE argument is irrelevant, because one crate on 8×8 has one real deadlock, the corner, and it's visible instantly. The real problem is that Sokoban is reactive (nudge and watch), not planning, and d-pad overshoot turns it into a control test. "Single best" was overclaim.

   What works is a Fluffy path-queue:
   - A 4×4 grid growing to 6×6, with a bone and a rock or two.
   - A tray of six to eight slots.
   - Big arrow cards in absolute screen directions (up/down/left/right), because relative turn-left/turn-right is what defeats 7-year-olds.
   - She taps cards, taps Go, and Fluffy walks and stops where the plan breaks. The tray stays so she fixes one card.
   - No deadlock, free reset, and an optional step button.
   - A repeat card only after she's solid.

4. **P1.** The deciding number is the first-load payload, in MB, of a stripped luanti-wasm plus a minimal game on her tablet. Gemini's 244 MiB is the Mineclonia repo, not a shipped size, so measure it. Above ~30 MB against a ~3 MB PWA, P2 is dead, and touch controls and a save outside yours are further strikes. P3 ships nothing.

   Also fix the doc. At 64×64, use plain instancing of exposed blocks and skip greedy merging. Treat vyse12138 as reference only, since its last code commit was Apr 2023.

   Is a Minecraft-style world without Minecraft's blocks satisfying? The name and textures aren't the whole appeal. The verbs are: place, break, keep. But "Minecraft" is also playground currency, and if she plays the real game, a mob-less island is a twenty-minute toy. Find out which she is.

5. **Week 1:** Ship pattern lanterns (3→5 lanterns) and riddle friend (~12 riddles) as world objects paying Spark/Bloom, with no timers. Add a locked portal ring that counts solved puzzles.

   **Week 2:** Ship the Fluffy path-queue with six levels.

   **Day 14:** Do a throwaway half-day P1 spike on her actual tablet, not shipped. Use a flat 32×32 island, instanced exposed blocks, and tap place/break with a mode toggle.

   **Stop if:**
   - She clears everything in one sitting and doesn't return. Content is eaten, so go to the portal sooner.
   - There are three or more resets or abandons on one level. Tune it; don't add more.
   - The spike runs under ~30 fps, or touch editing is unfinished after two days. The portal shrinks or dies.
   - main.js growth exceeds what you'd tolerate.

   If she digs or stacks unprompted, move the spike earlier.

## ONE PATH
1. Week 1: lanterns and riddles, plus a locked portal ring that counts solved puzzles.
2. Week 2: Fluffy path-queue with absolute arrows and six levels; watch her reset behaviour.
3. Day 14: throwaway P1 spike on her tablet. Kill it under ~30 fps or with no touch edit in two days.
4. If it passes: a lazy-loaded voxel module file with its own save slice, a ~48×48 island, instanced exposed blocks, and a place/break toggle.
5. Give the island a purpose (Fluffy's house, errand hooks, persistent builds), or it's a twenty-minute toy.
6. Defer words, mosaic, balance scale and Luanti. Revisit Luanti only if she asks for survival and the measured payload is under ~30 MB.

## MINE
- **MINE 1: half.** Reusing the vocabulary (tap, no timers, re-ask, pay out) and math.js is right. But openGate is a modal quiz, and lanterns, the path-queue and hidden objects need in-world interaction, so Gemini is right that not everything hangs off it.
- **MINE 2: right.** It fits a solo, no-rewrite author. Keep the voxel code in a lazily loaded module file so main.js doesn't grow and the valley doesn't pay the load cost.
- **MINE 3: right.** Building has to be the reward. But "never look like Minecraft" is overstated, since cubes on a texture atlas read as a block world to a 7-year-old. The real hazard is a build with no persistence or purpose.
