### Dashboard "SIX DOORS" copy removed; landing page trimmed (2026-12-21)

**Why.** (1) `omega-calm-home.js:114` said "Six doors, everything inside" and `omega-tour.js:266-273` said "SIX DOORS ... The same six doors stay with you on every page", but the dock (`nav.js` `DOOR_LABEL`) has seven doors: HOME, ME, LIFE, GROW, MONEY, PEOPLE, UNIVERSE. The dashboard's tiles are six because HOME is the page you are on. A typed count was wrong in two places and would drift again. (2) `index.html` measured 10,812px tall at 390px and 5,494px at 1440px; per section on a phone: hero 1706, "figure" 2126, realms 917, vision 852, directory 621, discovery 1253, JS-injected world atlas 2342.

**Fix.** Doors: no count in member-facing copy. Subtitle "Everything is behind one of these"; tour steps "WHERE TO" and "The dock keeps these doors, and Home, with you on every page". Landing: removed the static `omega-figure` section from `index.html` (7 capability cards that repeated the hero rail and realm strip; no inbound `#figure` reference anywhere); `installWorldAtlas()` in `omega-visual-runtime.js` now returns early at <=900px, since the realm strip and directory already list those destinations. Atlas code, its CSS and the figure's CSS are untouched because tests pin them.

**Verified.** Headless Chromium, signed out, same harness: 390px 10,812 -> 6,318px; 820px -> 4,837px; 1440px 5,494 -> 4,269px (atlas still shown on desktop). 0 page errors and no horizontal overflow at all three widths. Dashboard heading reads "Where to? EVERYTHING IS BEHIND ONE OF THESE", 6 tiles. Gates: `unittest discover -s scripts/tests` 2792 tests OK (15 skipped), `test_omega_world_atlas.js` PASS, audit 0 critical / 8 warnings (baseline), reachability, module-contract, page-count-claims, i18n-contract, user-journey-contract, omega-registry --check, check-inline-js all pass; `verify-runtime.js` PASS on 18 pages (needed a scratchpad symlink from browser revision 1243 to the 1260 the scratchpad Playwright wants). The runtime verifier and `omega_fabric_audit.py` (VERIFIED=6 PARTIAL=2 UNVERIFIED=1) were run with my change stashed first and gave the same output, so those two are not caused by it.

**Not done / not verified.** `/evidence.html` and `/world.html` were linked from the removed section and are no longer linked from the landing page; both remain in the nav (reachability gate passes) but a visitor who is not signed in cannot see the nav. The atlas is decided once at load: rotating a tablet from narrow to wide will not add it. `index.html` is not one of the 18 pages `verify-runtime.js` covers; it was checked with my own measurements and a screenshot of the hero/realm junction only. 6.3k px on a phone is still long (hero alone is 1.7k). No usage data exists to say which cut sections members actually read. Removed copy is not translated anywhere else (the strings were English-only, no `data-i18n`).

---

### Landing page trimmed a second time (2026-12-21, same day)

**Why.** After the first trim the phone page was still 6,318px: realms 917, vision 852, directory 621, discovery 1,253, plus the hero (1,706).

**Fix.** Removed the `omega-discovery` section from `index.html` (marketing copy; its four links `/media /profile /creator /intelligence` all remain in the hero rail, realm strip and nav, checked by set difference). The `ohz-directory` was NOT removed: its own comment says it exists so 14 pages are not orphaned. It is now a closed `<details class="ohz-dir-fold">` with the same 15 links in the DOM (`omega-landing-system.css`, appended block).

**Verified.** Same harness, signed out: 390px 6,318 -> 4,566px; 820px 4,837 -> 3,666px; 1440px 4,269 -> 3,418px (10,812 / 5,494 originally). Closed fold is a 44px summary; clicking it opens it (15 links visible, +515px at 390px) and 0 page errors at all three widths. Scans on `index.html`: taps 0, duplicate ids 0, horizontal overflow 0/1. `unittest discover -s scripts/tests` 2792 OK (15 skipped), audit 0 critical / 8 warnings, reachability, user-journey, page-count, i18n, registry --check, inline-js, atlas test all pass.

**Not done / not verified.** The fourteen directory pages are now behind a tap for a signed-out visitor (no longer visible at a glance) but still in the DOM. The vision section (852px on a phone, four stacked pillars) is untouched. `verify-runtime.js` was not re-run for this change (it does not cover `index.html`). The summary has no translation: the strings it replaces were English-only. No usage data exists to say what visitors read.

---

### Vision section shorter on phones (2026-12-21, same day)

**Why.** `#vision` measured 852px at 390px: 80px of section padding, a 136px three-line headline, and four pillar rows at 85px each (42x46 hexes, 10px row padding).

**Fix.** CSS only, plus one inline-style minimum. `@media (max-width:700px)` block appended to `omega-landing-system.css`, scoped to `.ohz-band` so the hero rail (same `.ohz-rail-*` / `.ohz-hex` classes) is unchanged: band padding 40->28px and gap 24->16px, hex 42x46->34x37, row padding 10x12->6x4, tighter description line-height. The headline's inline `clamp(30px,3.9vw,54px)` became `clamp(26px,3.9vw,54px)` in `index.html`; that only changes widths under ~670px. Text size of the pillar descriptions is unchanged.

**Verified.** Same harness, signed out. `#vision` height: 390px 852->672 (-180); 320px 720; 700px 589; 820px 747 and 1440px 543 (both unchanged, the block is <=700px only). Whole page at 390px 4,566->4,387px. Headline 136->88px (two lines). No horizontal overflow, no clipped children, 0 page errors at 320/390/700/820/1440. Screenshot at 390px read by eye: pillars legible, hexes intact. `unittest discover -s scripts/tests` 2792 OK (15 skipped), audit 0 critical / 8 warnings, registry --check, page-count-claims, i18n-contract pass; scans on `index.html`: taps 0, duplicate ids 0, overflow 0/1.

**Not done / not verified.** The intro paragraph already folds to two lines with a "MORE" button on phones (existing behaviour, not touched). I did not measure a before/after pixel-noise floor, so "legible" is my reading of one screenshot at 390px, not a contrast measurement. Not checked on a real device or on iOS Safari.
