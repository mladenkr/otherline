# Progress
Build 0.1.1 · 22 December 2026 · spent: **0 of 1,000 Magnific credits**

| Milestone | State |
|---|---|
| 1 Preproduction | Done: `docs/DESIGN.md`, full script in `content/script/` |
| 2 Mechanics prototype | Done: `docs/BALANCE.md` |
| 3 End-to-end rough build | Done: whole chapter playable with stand-in art |
| 4 Presentation | **Blocked on art.** Interface, music and effects are in; audio measured (−20 to −25 LUFS, no clipping), not yet heard by a person |
| 5 Review, final captures, recording, handoff | Not started |

## Checks on this build
- 36 automated tests pass (rules 22, story 11, tactics 3).
- Real-browser full runs: Chromium 1920×1080 and 1280×720, Firefox 1920×1080. Both routes, both endings, all eight story combinations. Defeat, plain retry and steadied retry exercised.
- Reload mid-fight restores the exact state. Double-clicks commit once.
- Extracted archive plays through offline.

## Next, when Magnific's tools are available in the session
1. Confirm in the catalog: `images_generate` with `muse-image-2`, 2K, one image per request. Read the balance. Run `simulate_cost` for the exact arguments.
2. Buy one asset (`rei_neutral`), take it all the way into the game, inspect at 300% on black, white, magenta and the real background.
3. Then the rest of `content/art-manifest.json`: 52 images, 520 credits **if** the quote is 10 each. Stop and re-plan if it is not.
4. Keep the private ledger in `private/ledger.json` (git-ignored). Finished files go to `public/art/<id>.webp`; the build picks them up.

## Known issues
- Characters, places and cards are plain drawn stand-ins.
- Choice panels sit over the lower half of the cast; re-check against real art.
- Gameplay recording not yet made. `tools/cutout.py` is tested only on a synthetic image.

## Changes in 0.1.1
Howl warning no longer hidden behind the recorder; menus draw above choices; gallery tiles fixed; music levels evened; Rei's last reflection rewritten because it contradicted the reveal.
