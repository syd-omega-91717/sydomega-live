### Script bible for the twelve concept reels (2026-12-16)

**Why.** `movies.html` showed twelve concept reels with one-line blurbs and no production material. The request was for film-script production; the platform's own banner says the reels are not feature films, so the material had to be labelled as fiction and as proposals.

**What.** A `SCRIPT BIBLE` section on `movies.html`: per reel a logline, three acts, a scene list, a three-line cold open and a four-shot list (lens, move, sound cue). Written by Claude for this platform's lore, consistent with each reel's existing blurb (element, god, sign unchanged). Data is an inline array rendered with `textContent` (no `innerHTML`), so no markup path exists. The accent colour is read from each tile's own `--omv-c`, not copied.

**Verified.** Real render, signed-in stub: 12 `details` entries, 0 page errors, no horizontal overflow at 1280 and 390 px (scrollWidth equals innerWidth), accent colour resolves (`#E86A3A` on reel I), every entry has a cold open. Screenshot inspected at 1280. `check-inline-js.py` clean. Renderer lives in `omega-film-scripts.js` (loaded with `src`), because `csp-inline-ratchet` refuses new inline scripts; contract suite 106 gates, 0 failing; `scripts/tests` 2749 tests OK (15 skipped).

**Not done / not verified.** These are treatments, not screenplays; the dialogue is three lines per reel. Nothing was checked against `OmegaCanon` beyond the existing blurbs. No i18n: the copy is English only and is not wired to `data-i18n`, so the six language packs do not cover it. Reading order and screen-reader behaviour of the `details` list were not tested.
