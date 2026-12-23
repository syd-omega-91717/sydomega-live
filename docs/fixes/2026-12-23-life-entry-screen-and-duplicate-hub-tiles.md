### Life entry screen is labelled and reordered; hubs no longer list one page twice (2026-12-23)

**Why.** Production has mood, goals and profile entries switched on (`platform_settings`: `life_profile_enabled`,
`life_profile_items_enabled`, `life_profile_daily_enabled` all true) with 9 profiles and 0 rows in all four member tables
(queried 2026-12-23). On the entry screen the mood and energy taps had no visible question, the add buttons sat below an
empty chart, and daily progress was three unlabelled circles. Separately, hub "Start here" strips gave two slots to one
page: Cosmos (Astral Houses + Houses), Achieve (Ladder), Ascend (Deep Work + Focus), Services (Commissions + Contracts),
Invest (Investment Engine + Investment). Cosmos also printed its lattice figure three times in one title bar.

**Fix.** `omega-life-sky.js` / `css/omega-life-sky.css`: labelled questions, add buttons before the reading, worded daily
steps, an empty-state instruction shown only when adding is switched on. `omega-calm-hubs.js`: tiles are unique by
destination page, not only by name. `cosmos.html`: the repeated figure is removed from the title bar.

**Verified.** `mylife.html` rendered at 1366 and 390 with flags stubbed on. Tile lists of 13 hubs read in Chromium: no
destination appears twice. `verify-runtime.js --pages` on 9 touched pages: PASS. New test
`scripts/tests/test_calm_hub_tiles_unique.py`.

**Not done / not verified.** Not seen on production. `media.html` and `sovereign-ai.html` show no tile strip (unchanged
by this entry). Whether the clearer screen leads members to enter anything is unmeasured.
